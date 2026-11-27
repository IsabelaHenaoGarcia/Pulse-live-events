// Observer del Model; simula una notificación por correo escribiendo el cambio en el log.
// El publicador no depende de un proveedor de correo real.
import { SeatChangedEvent } from '../../types';
import { SeatObserver } from './seat-observer';

export class EmailNotifier implements SeatObserver {
  // Registra el aviso simulado para que pueda inspeccionarse durante el desarrollo.
  onSeatChanged(event: SeatChangedEvent): void {
    console.info(`Notificación simulada: asiento ${event.seatId} cambió a ${event.currentStatus}.`);
  }
}
