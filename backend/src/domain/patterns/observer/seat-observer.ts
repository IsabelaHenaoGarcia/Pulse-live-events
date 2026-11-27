// Observer del Model; declara el aviso que recibe cada observador de asientos.
// El publicador solo conoce esta interfaz y no las clases que reaccionan al cambio.
import { SeatChangedEvent } from '../../types';

export interface SeatObserver {
  // Procesa un cambio de asiento publicado por el sujeto.
  onSeatChanged(event: SeatChangedEvent): void;
}
