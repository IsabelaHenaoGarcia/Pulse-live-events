// Factory Method del Model; separa la creación de entradas del flujo de checkout.
// Cada subclase decide qué Ticket concreto crear con la configuración recibida.
import { randomUUID } from 'node:crypto';
import { Money } from '../../types';
import { Seat } from '../../entities/seat.entity';
import { Ticket } from '../../entities/ticket.entity';

export abstract class TicketFactory {
  // Conserva el precio base definido por la configuración del evento.
  protected readonly basePrice: Money;
  // Conserva los beneficios definidos por el organizador.
  protected readonly ticketBenefits: string[];

  // Prepara la configuración común que usarán las fábricas concretas.
  protected constructor(basePrice: Money, benefits: string[]) {
    this.basePrice = basePrice;
    this.ticketBenefits = [...benefits];
  }

  // Crea la entrada concreta para el asiento y usuario recibidos.
  abstract createTicket(seat: Seat, ownerId: string): Ticket;

  // Genera un identificador único sin acoplar al consumidor a la implementación.
  protected createId(): string {
    return randomUUID();
  }
}
