// Factory Method del Model; encapsula la elección y construcción de GeneralTicket.
// Checkout pide una Ticket y no necesita conocer su constructor concreto.
import { Money } from '../../types';
import { Seat } from '../../entities/seat.entity';
import { GeneralTicket } from '../../entities/general-ticket.entity';
import { Ticket } from '../../entities/ticket.entity';
import { TicketFactory } from './ticket.factory';

export class GeneralTicketFactory extends TicketFactory {
  // Recibe la configuración general del evento sin inventar precios por defecto.
  constructor(basePrice: Money, benefits: string[]) {
    super(basePrice, benefits);
  }

  // Construye una entrada general vinculada al asiento y propietario.
  createTicket(seat: Seat, ownerId: string): Ticket {
    return new GeneralTicket(this.createId(), ownerId, seat, this.basePrice, this.ticketBenefits);
  }
}
