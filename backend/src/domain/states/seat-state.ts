// State del Model: cada estado decide las acciones válidas sin condicionales por estado.
import { Seat } from '../entities/seat.entity';
import { SeatStatus } from '../types';

// Define las acciones que cada estado concreto debe permitir o rechazar.
export interface SeatState {
  readonly status: SeatStatus;
  hold(seat: Seat, userId: string): SeatState;
  release(seat: Seat): SeatState;
  sell(seat: Seat, userId: string): SeatState;
  expire(seat: Seat): SeatState | null;
}
