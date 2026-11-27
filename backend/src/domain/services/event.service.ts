// Servicio del Model; publica, lista y resume eventos a través de sus puertos.
// No consulta directamente una implementación concreta de persistencia.
import { Inject } from '@nestjs/common';
import { Event } from '../entities/event.entity';
import { EventRepository } from '../repositories/event.repository';
import { SalesMetrics } from '../types';
import { DOMAIN_TOKENS } from '../tokens';
import { SalesMetricsObserver } from '../patterns/observer/sales-metrics.observer';

export class EventService {
  // Recibe el puerto de eventos y el observador de ventas por evento.
  constructor(
    @Inject(DOMAIN_TOKENS.eventRepository) private readonly events: EventRepository,
    @Inject(DOMAIN_TOKENS.salesMetricsObserver) private readonly metricsObserver: SalesMetricsObserver,
  ) {}

  // Guarda un evento publicado por la organización.
  async publish(event: Event): Promise<void> {
    await this.events.save(event);
  }

  // Devuelve todos los eventos disponibles.
  list(): Promise<Event[]> {
    return this.events.findAll();
  }

  // Devuelve el total de ventas observadas para el evento solicitado.
  async metrics(eventId: string): Promise<SalesMetrics> {
    await this.events.findById(eventId);
    return { eventId, totalSales: this.metricsObserver.getTotalSales(eventId) };
  }
}
