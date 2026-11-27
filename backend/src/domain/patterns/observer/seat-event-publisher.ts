// Observer del Model; distribuye cambios de asiento a los observadores suscritos.
// Mantiene desacoplado al emisor de las notificaciones y métricas que reaccionan.
import { SeatChangedEvent } from '../../types';
import { SeatObserver } from './seat-observer';

export class SeatEventPublisher {
  // Conserva los observadores activos sin registrar duplicados.
  private readonly observers = new Set<SeatObserver>();

  // Añade un observador para que reciba los siguientes cambios.
  subscribe(observer: SeatObserver): void {
    this.observers.add(observer);
  }

  // Retira un observador para que deje de recibir cambios.
  unsubscribe(observer: SeatObserver): void {
    this.observers.delete(observer);
  }

  // Entrega el mismo evento a todos los observadores suscritos.
  publish(event: SeatChangedEvent): void {
    this.observers.forEach((observer) => observer.onSeatChanged(event));
  }
}
