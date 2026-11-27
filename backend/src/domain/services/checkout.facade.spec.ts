// Pruebas unitarias de CheckoutFacade; verifican coordinación e idempotencia de compra.
import { Order } from '../entities/order.entity';
import { Seat } from '../entities/seat.entity';
import { TicketType } from '../enums/ticket-type.enum';
import { GeneralTicketFactory } from '../patterns/factory-method/general-ticket.factory';
import { TicketFactoryRegistry } from '../patterns/factory-method/ticket-factory.registry';
import { MockPaymentGateway } from '../patterns/payment/mock-payment.gateway';
import { CheckoutFacade } from './checkout.facade';

// Crea un asiento que pertenece a un evento y está retenido por la compradora.
function createHeldSeat(): Seat {
  const seat = new Seat('seat-1', 'A', 1, 1, TicketType.GENERAL, 'event-1');
  seat.hold('user-1');
  return seat;
}

// Prepara una fachada con dependencias falsas para probar solo la orquestación.
function createFacade() {
  const seat = createHeldSeat();
  const seatService = { confirmSale: jest.fn().mockResolvedValue(undefined) };
  const pricingService = { quote: jest.fn().mockReturnValue(100) };
  const order = new Order('order-1', 'user-1', 100);
  const orderService = {
    create: jest.fn().mockResolvedValue(order),
    markPaid: jest.fn().mockResolvedValue(undefined),
    cancel: jest.fn().mockResolvedValue(undefined),
    refund: jest.fn().mockResolvedValue(undefined),
  };
  const seatRepository = { findById: jest.fn().mockResolvedValue(seat) };
  const holdStore = { holderOf: jest.fn().mockResolvedValue('user-1') };
  const eventRepository = { findById: jest.fn().mockResolvedValue({ id: 'event-1' }) };
  const paymentGateway = new MockPaymentGateway();
  const registry = new TicketFactoryRegistry(new Map([
    [TicketType.GENERAL, new GeneralTicketFactory(100, [])],
  ]));
  const idempotencyStore = new Map();
  const facade = new CheckoutFacade(
    seatService as never,
    pricingService as never,
    orderService as never,
    registry,
    paymentGateway,
    seatRepository as never,
    holdStore as never,
    eventRepository as never,
    async () => ({ occupancyPercentage: 10 }),
    idempotencyStore,
  );
  return { facade, seatService, orderService, paymentGateway, idempotencyStore };
}

// Forma una petición mínima con identificador idempotente.
function createRequest(paymentToken = 'tok_visa') {
  return { userId: 'user-1', seatIds: ['seat-1'], paymentToken, idempotencyKey: 'checkout-123' };
}

describe('CheckoutFacade', () => {
  // Comparte el resultado y hace una sola orden aunque la petición se repita a la vez.
  it('returns the same in-flight checkout result for a repeated request', async () => {
    const { facade, orderService, seatService } = createFacade();
    const first = facade.checkout(createRequest());
    const retry = facade.checkout(createRequest());
    const [firstOrder, retryOrder] = await Promise.all([first, retry]);
    expect(retryOrder).toBe(firstOrder);
    expect(orderService.create).toHaveBeenCalledTimes(1);
    expect(seatService.confirmSale).toHaveBeenCalledTimes(1);
  });

  // Rechaza reutilizar una clave cuando los datos de la compra cambiaron.
  it('rejects a repeated key with a different payment request', async () => {
    const { facade } = createFacade();
    const pending = facade.checkout(createRequest());
    expect(() => facade.checkout(createRequest('tok_mastercard'))).toThrow();
    await pending;
  });
});
