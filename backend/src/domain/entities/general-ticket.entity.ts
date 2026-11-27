// Ticket concreto del Model; representa una entrada general creada por su fábrica.
import { Money } from '../types';
import { Seat } from './seat.entity';
import { Ticket } from './ticket.entity';

export class GeneralTicket extends Ticket {
  // Crea una entrada general con precio y beneficios configurados externamente.
  constructor(id: string, ownerId: string, seat: Seat, price: Money, benefits: string[]) {
    super(id, ownerId, seat, price, benefits);
  }

  // Devuelve el precio base de esta entrada general.
  basePrice(): Money {
    return this.price;
  }

  // Devuelve una copia de los beneficios para proteger la lista interna.
  benefits(): string[] {
    return [...this.includedBenefits];
  }
}
