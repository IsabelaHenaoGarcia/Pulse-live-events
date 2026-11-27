// Servicio del Model; coordina estado de asientos, retenciones, persistencia y avisos.
// Depende de puertos para que Postgres y Redis puedan sustituirse.
import { Inject } from '@nestjs/common';
import { DomainException } from '../domain.exception';
import { EventRepository } from '../repositories/event.repository';
import { SeatHoldStore } from '../repositories/seat-hold.store';
import { SeatRepository } from '../repositories/seat.repository';
import { SeatChangedEvent, SeatMapItem } from '../types';
import { DOMAIN_TOKENS } from '../tokens';
import { SeatEventPublisher } from '../patterns/observer/seat-event-publisher';

export class SeatService {
  // Recibe el puerto de datos de asientos.
  constructor(
    @Inject(DOMAIN_TOKENS.seatRepository) private readonly seats: SeatRepository,
    @Inject(DOMAIN_TOKENS.seatHoldStore) private readonly holds: SeatHoldStore,
    private readonly publisher: SeatEventPublisher,
    @Inject(DOMAIN_TOKENS.eventRepository) private readonly events: EventRepository,
    @Inject(DOMAIN_TOKENS.seatHoldTtl) private readonly holdTtlMilliseconds: number,
  ) {}

  // Devuelve el mapa público de asientos del evento sin revelar titulares de retención.
  async listSeats(eventId: string): Promise<SeatMapItem[]> {
    const seats = await this.seats.findByEvent(eventId);
    return seats.map((seat) => ({
      id: seat.id,
      section: seat.section,
      row: seat.row,
      number: seat.number,
      tier: seat.tier,
      status: seat.getStatus(),
    }));
  }

  // Reserva el asiento en Redis y luego persiste el estado retenido.
  async holdSeat(seatId: string, userId: string): Promise<void> {
    const held = await this.holds.tryHold(seatId, userId, this.holdTtlMilliseconds);
    if (!held) throw new DomainException('El asiento ya está retenido.', 'SEAT_CONFLICT');
    try {
      const seat = await this.seats.findById(seatId);
      const previousStatus = seat.getStatus();
      seat.hold(userId);
      await this.seats.save(seat);
      this.publishChange(seat, previousStatus, userId, 0);
    } catch (error) {
      await this.holds.release(seatId, userId);
      throw error;
    }
  }

  // Libera la retención persistida y avisa a los observadores.
  async releaseSeat(seatId: string, userId: string): Promise<void> {
    const holderId = await this.holds.holderOf(seatId);
    if (holderId !== userId) throw new DomainException('Solo quien retuvo el asiento puede liberarlo.', 'SEAT_CONFLICT');
    const seat = await this.seats.findById(seatId);
    const previousStatus = seat.getStatus();
    seat.release();
    await this.seats.save(seat);
    await this.holds.release(seatId, userId);
    this.publishChange(seat, previousStatus, holderId, 0);
  }

  // Confirma la venta con bloqueo optimista y borra la retención de Redis.
  async confirmSale(seatId: string, userId: string): Promise<void> {
    const activeHolder = await this.holds.holderOf(seatId);
    if (activeHolder !== userId) {
      throw new DomainException('La retención del asiento expiró o pertenece a otro usuario.', 'SEAT_CONFLICT');
    }
    const seat = await this.seats.findById(seatId);
    const previousStatus = seat.getStatus();
    seat.sell(userId);
    await this.seats.save(seat);
    await this.holds.release(seatId, userId);
    this.publishChange(seat, previousStatus, userId, 1);
  }

  // Revisa los eventos y libera en base de datos las retenciones cuyo TTL expiró.
  async expireHolds(): Promise<void> {
    const events = await this.events.findAll();
    for (const event of events) {
      const seats = await this.seats.findByEvent(event.id);
      for (const seat of seats) {
        const holderId = await this.holds.holderOf(seat.id);
        const previousStatus = seat.getStatus();
        const expired = holderId === null && seat.expireHold();
        if (expired) {
          await this.seats.save(seat);
          this.publishChange(seat, previousStatus, null, 0);
        }
      }
    }
  }

  // Construye un aviso con el cambio ya persistido y lo envía al publicador.
  private publishChange(seat: import('../entities/seat.entity').Seat, previousStatus: import('../types').SeatStatus, userId: string | null, salesDelta: number): void {
    const event: SeatChangedEvent = {
      eventId: seat.eventId ?? '',
      seatId: seat.id,
      previousStatus,
      currentStatus: seat.getStatus(),
      userId,
      salesDelta,
      changedAt: new Date(),
    };
    this.publisher.publish(event);
  }
}
