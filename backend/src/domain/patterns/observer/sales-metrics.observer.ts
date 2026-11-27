// Observer del Model; acumula las ventas comunicadas por eventos de asiento.
// El evento trae el incremento calculado por quien conoce la operación de negocio.
import { SeatChangedEvent } from '../../types';
import { SeatObserver } from './seat-observer';

export class SalesMetricsObserver implements SeatObserver {
  // Cuenta las ventas acumuladas por evento.
  private readonly salesByEvent = new Map<string, number>();

  // Suma el incremento de venta comunicado con el evento.
  onSeatChanged(event: SeatChangedEvent): void {
    const currentSales = this.salesByEvent.get(event.eventId) ?? 0;
    this.salesByEvent.set(event.eventId, currentSales + event.salesDelta);
  }

  // Devuelve el total de ventas observado hasta el momento.
  getTotalSales(eventId?: string): number {
    return eventId === undefined
      ? [...this.salesByEvent.values()].reduce((total, sales) => total + sales, 0)
      : this.salesByEvent.get(eventId) ?? 0;
  }
}
