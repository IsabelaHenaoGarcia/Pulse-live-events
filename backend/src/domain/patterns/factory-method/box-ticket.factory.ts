// Factory Method del Model; encapsula la elección y construcción de BoxTicket.
// El resto del sistema recibe Ticket y no necesita distinguir una entrada de palco.
import { Money } from '../../types';
import { Seat } from '../../entities/seat.entity';
import { BoxTicket } from '../../entities/box-ticket.entity';
import { Ticket } from '../../entities/ticket.entity';
import { TicketFactory } from './ticket.factory';

export class BoxTicketFactory extends TicketFactory {
  // Recibe la configuración de palco del evento sin inventar precios por defecto.
  constructor(basePrice: Money, benefits: string[]) {
    super(basePrice, benefits);
  }

  // Construye una entrada de palco vinculada al asiento y propietario.
  createTicket(seat: Seat, ownerId: string): Ticket {
    return new BoxTicket(this.createId(), ownerId, seat, this.basePrice, this.ticketBenefits);
  }
}
