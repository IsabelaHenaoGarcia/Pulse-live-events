// Facade del Model; coordina precio, entradas, orden, pago y venta en una sola operación.
// Oculta al controller el orden de llamadas y evita que conozca varios servicios.
import { Inject } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DomainException } from '../domain.exception';
import { Order } from '../entities/order.entity';
import { TicketFactoryRegistry } from '../patterns/factory-method/ticket-factory.registry';
import { PaymentGateway } from '../patterns/payment/payment-gateway';
import { EventRepository } from '../repositories/event.repository';
import { SeatRepository } from '../repositories/seat.repository';
import { SeatHoldStore } from '../repositories/seat-hold.store';
import { CheckoutRequest, DemandSnapshot } from '../types';
import { DOMAIN_TOKENS } from '../tokens';
import { OrderService } from './order.service';
import { PricingService } from './pricing.service';
import { SeatService } from './seat.service';

export class CheckoutFacade {
  // Conserva el identificador de pago para reembolsar durante la vida del proceso.
  private readonly paymentIdsByOrder = new Map<string, string>();
  // Conserva los servicios y puertos que participan en una compra.
  constructor(
    private readonly seats: SeatService,
    private readonly pricing: PricingService,
    private readonly orders: OrderService,
    private readonly factories: TicketFactoryRegistry,
    @Inject(DOMAIN_TOKENS.paymentGateway) private readonly payments: PaymentGateway,
    @Inject(DOMAIN_TOKENS.seatRepository) private readonly seatRepository: SeatRepository,
    @Inject(DOMAIN_TOKENS.seatHoldStore) private readonly holdStore: SeatHoldStore,
    @Inject(DOMAIN_TOKENS.eventRepository) private readonly eventRepository: EventRepository,
    @Inject(DOMAIN_TOKENS.demandSnapshot) private readonly demandForEvent: (eventId: string) => Promise<DemandSnapshot>,
    @Inject(DOMAIN_TOKENS.idempotencyStore) private readonly idempotencyResults: Map<string, { requestHash: string; result: Promise<Order> }>,
  ) {}

  // Ejecuta el flujo idempotente para todos los asientos solicitados.
  checkout(request: CheckoutRequest): Promise<Order> {
    const requestHash = createHash('sha256')
      .update(JSON.stringify({ userId: request.userId, seatIds: request.seatIds, paymentToken: request.paymentToken, coupon: request.coupon ?? '' }))
      .digest('hex');
    const existing = this.idempotencyResults.get(request.idempotencyKey);
    if (existing) {
      if (existing.requestHash !== requestHash) {
        throw new DomainException('La clave idempotente ya se usó con otra petición.', 'IDEMPOTENCY_CONFLICT');
      }
      return existing.result;
    }
    const pending = this.processCheckout(request);
    this.idempotencyResults.set(request.idempotencyKey, { requestHash, result: pending });
    pending.catch(() => this.idempotencyResults.delete(request.idempotencyKey));
    return pending;
  }

  // Cancela una orden y libera sus asientos asociados.
  async cancel(orderId: string): Promise<void> {
    await this.orders.cancel(orderId);
  }

  // Reembolsa el pago asociado y cambia la orden a estado reembolsado.
  async refund(orderId: string): Promise<void> {
    await this.orders.refund(orderId);
    const paymentId = this.paymentIdsByOrder.get(orderId);
    if (!paymentId) throw new DomainException('No se encontró el pago de la orden.', 'PAYMENT_NOT_FOUND');
    await this.payments.refund(paymentId);
    this.paymentIdsByOrder.delete(orderId);
  }

  // Orquesta validación de retención, precios, pago, orden y venta confirmada.
  private async processCheckout(request: CheckoutRequest): Promise<Order> {
    if (request.seatIds.length === 0) throw new DomainException('Selecciona al menos un asiento.');
    const uniqueSeatIds = new Set(request.seatIds);
    if (uniqueSeatIds.size !== request.seatIds.length) throw new DomainException('No repitas asientos en una compra.');
    const loadedSeats = await Promise.all(request.seatIds.map((seatId) => this.seatRepository.findById(seatId)));
    const firstEventId = loadedSeats[0].eventId;
    if (!firstEventId || loadedSeats.some((seat) => seat.eventId !== firstEventId)) {
      throw new DomainException('Una orden solo puede incluir asientos de un evento.');
    }
    const event = await this.eventRepository.findById(firstEventId);
    const demand = await this.demandForEvent(event.id);
    const quotedTickets = await Promise.all(loadedSeats.map(async (seat) => {
      if (await this.holdStore.holderOf(seat.id) !== request.userId) {
        throw new DomainException(`El usuario no retiene el asiento ${seat.id}.`, 'SEAT_CONFLICT');
      }
      const price = this.pricing.quote(seat, demand, request.coupon ?? '');
      const factory = this.factories.forTier(seat.tier);
      const ticket = factory.createTicket(seat, request.userId);
      return { ticket, price };
    }));
    const total = quotedTickets.reduce((sum, item) => sum + item.price, 0);
    const payment = await this.payments.charge(total, request.paymentToken, request.idempotencyKey);
    if (payment.status !== 'SUCCEEDED') throw new DomainException('El pago fue rechazado.', 'PAYMENT_FAILED');
    const order = await this.orders.create(request.userId, quotedTickets.map((item) => item.ticket), total);
    try {
      for (const seat of loadedSeats) await this.seats.confirmSale(seat.id, request.userId);
      await this.orders.markPaid(order.id);
      order.pay();
      this.paymentIdsByOrder.set(order.id, payment.paymentId);
      return order;
    } catch (error) {
      await this.payments.refund(payment.paymentId);
      await this.orders.cancel(order.id);
      throw error;
    }
  }

}
