// State del Model; un asiento vendido es terminal y rechaza nuevas operaciones.
import { DomainException } from '../domain.exception';
import { SeatState } from './seat-state';
import { Seat } from '../entities/seat.entity';

export class SoldState implements SeatState {
  readonly status = 'SOLD' as const;
  // Rechaza retener un asiento cuya entrada ya fue vendida.
  hold(_seat: Seat, _userId: string): SeatState {
    throw new DomainException('No se puede retener un asiento vendido.');
  }

  // Rechaza liberar un asiento vendido para evitar que vuelva al inventario.
  release(_seat: Seat): SeatState {
    throw new DomainException('No se puede liberar un asiento vendido.');
  }

  // Rechaza vender de nuevo el asiento para proteger contra sobreventa.
  sell(_seat: Seat, _userId: string): SeatState {
    throw new DomainException('El asiento ya fue vendido.');
  }

  // Informa que una venta no expira como una retención temporal.
  expire(_seat: Seat): SeatState | null {
    return null;
  }
}
