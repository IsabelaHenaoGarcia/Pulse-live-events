// State del Model; un asiento libre solo puede retenerse, no liberarse ni venderse.
import { DomainException } from '../domain.exception';
import { SeatState } from './seat-state';
import { HeldState } from './held.state';
import { Seat } from '../entities/seat.entity';

export class AvailableState implements SeatState {
  readonly status = 'AVAILABLE' as const;
  // Retiene el asiento para el usuario y devuelve el estado siguiente.
  hold(seat: Seat, userId: string): SeatState {
    seat.assignHolder(userId);
    return new HeldState();
  }

  // Rechaza liberar un asiento que ya estaba libre.
  release(_seat: Seat): SeatState {
    throw new DomainException('No se puede liberar un asiento disponible.');
  }

  // Rechaza vender un asiento libre porque todavía no tiene una retención válida.
  sell(_seat: Seat, _userId: string): SeatState {
    throw new DomainException('Solo se puede vender un asiento retenido.');
  }

  // Informa que no había una retención que vencer.
  expire(_seat: Seat): SeatState | null {
    return null;
  }
}
