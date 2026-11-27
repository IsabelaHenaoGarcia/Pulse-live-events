// Ticket concreto del Model; representa una entrada de palco creada por su fábrica.
import { Money } from '../types';
import { Seat } from './seat.entity';
import { Ticket } from './ticket.entity';

export class BoxTicket extends Ticket {
  // Crea una entrada de palco con precio y beneficios configurados externamente.
  constructor(id: string, ownerId: string, seat: Seat, price: Money, benefits: string[]) {
    super(id, ownerId, seat, price, benefits);
  }

  // Devuelve el precio base de esta entrada de palco.
  basePrice(): Money {
    return this.price;
  }

  // Devuelve una copia de los beneficios para proteger la lista interna.
  benefits(): string[] {
    return [...this.includedBenefits];
  }
}
