// Pruebas unitarias de Observer; comprueban publicación, bajas y reacciones independientes.
import { SeatChangedEvent } from '../../types';
import { EmailNotifier } from './email-notifier';
import { SalesMetricsObserver } from './sales-metrics.observer';
import { SeatEventPublisher } from './seat-event-publisher';
import { SeatObserver } from './seat-observer';

// Crea un evento de asiento que informa una venta confirmada.
function createSeatEvent(overrides: Partial<SeatChangedEvent> = {}): SeatChangedEvent {
  return {
    eventId: 'event-1',
    seatId: 'seat-1',
    previousStatus: 'HELD',
    currentStatus: 'SOLD',
    userId: 'user-1',
    salesDelta: 1,
    changedAt: new Date('2026-11-21T12:00:00Z'),
    ...overrides,
  };
}

describe('SeatEventPublisher', () => {
  // Entrega el cambio a cada observador suscrito.
  it('publishes an event to all subscribers', () => {
    const publisher = new SeatEventPublisher();
    const first: SeatObserver = { onSeatChanged: jest.fn() };
    const second: SeatObserver = { onSeatChanged: jest.fn() };
    const event = createSeatEvent();
    publisher.subscribe(first);
    publisher.subscribe(second);
    publisher.publish(event);
    expect(first.onSeatChanged).toHaveBeenCalledWith(event);
    expect(second.onSeatChanged).toHaveBeenCalledWith(event);
  });

  // Deja de entregar eventos a quien se desuscribió.
  it('stops notifying an unsubscribed observer', () => {
    const publisher = new SeatEventPublisher();
    const observer: SeatObserver = { onSeatChanged: jest.fn() };
    publisher.subscribe(observer);
    publisher.unsubscribe(observer);
    publisher.publish(createSeatEvent());
    expect(observer.onSeatChanged).not.toHaveBeenCalled();
  });

  // Comprueba que el notificador simulado registra el cambio en consola.
  it('logs the simulated email notification', () => {
    const log = jest.spyOn(console, 'info').mockImplementation(() => undefined);
    new EmailNotifier().onSeatChanged(createSeatEvent());
    expect(log).toHaveBeenCalledWith(expect.stringContaining('seat-1'));
    log.mockRestore();
  });

  // Acumula ventas y no altera el total ante eventos sin una venta.
  it('tracks the sales delta from published events', () => {
    const publisher = new SeatEventPublisher();
    const metrics = new SalesMetricsObserver();
    publisher.subscribe(metrics);
    publisher.publish(createSeatEvent());
    publisher.publish(createSeatEvent({ currentStatus: 'AVAILABLE', salesDelta: 0 }));
    expect(metrics.getTotalSales()).toBe(1);
  });

  // Permite registrar dos veces la misma instancia sin duplicar avisos.
  it('does not notify a duplicate subscription twice', () => {
    const publisher = new SeatEventPublisher();
    const observer: SeatObserver = { onSeatChanged: jest.fn() };
    publisher.subscribe(observer);
    publisher.subscribe(observer);
    publisher.publish(createSeatEvent());
    expect(observer.onSeatChanged).toHaveBeenCalledTimes(1);
  });
});
