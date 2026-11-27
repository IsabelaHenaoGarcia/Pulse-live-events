// State del Model; un asiento retenido puede liberarse o venderse, pero no retenerse otra vez.
import { DomainException } from '../domain.exception';
import { SeatState } from './seat-state';
import { AvailableState } from './available.state';
import { SoldState } from './sold.state';
import { Seat } from '../entities/seat.entity';

export class HeldState implements SeatState {
  readonly status = 'HELD' as const;
  // Rechaza una segunda retención porque el asiento ya tiene titular temporal.
  hold(_seat: Seat, _userId: string): SeatState {
    throw new DomainException('El asiento ya está retenido.');
  }

  // Quita el titular temporal y devuelve el asiento al inventario disponible.
  release(seat: Seat): SeatState {
    seat.clearHolder();
    return new AvailableState();
  }

  // Confirma la venta solo al usuario que tiene la retención activa.
  sell(seat: Seat, userId: string): SeatState {
    if (seat.getHolderId() !== userId) {
      throw new DomainException('Solo quien retuvo el asiento puede comprarlo.');
    }

    seat.clearHolder();
    return new SoldState();
  }

  // Limpia la retención vencida y devuelve el asiento al inventario disponible.
  expire(seat: Seat): SeatState | null {
    seat.clearHolder();
    return new AvailableState();
  }
}
