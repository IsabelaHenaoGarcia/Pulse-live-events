// Factory Method del Model; encapsula la elección y construcción de VipTicket.
// Nuevos tipos de entrada pueden agregarse sin cambiar a quien solicita el producto.
import { Money } from '../../types';
import { Seat } from '../../entities/seat.entity';
import { VipTicket } from '../../entities/vip-ticket.entity';
import { Ticket } from '../../entities/ticket.entity';
import { TicketFactory } from './ticket.factory';

export class VipTicketFactory extends TicketFactory {
  // Recibe la configuración VIP del evento sin inventar precios por defecto.
  constructor(basePrice: Money, benefits: string[]) {
    super(basePrice, benefits);
  }

  // Construye una entrada VIP vinculada al asiento y propietario.
  createTicket(seat: Seat, ownerId: string): Ticket {
    return new VipTicket(this.createId(), ownerId, seat, this.basePrice, this.ticketBenefits);
  }
}
