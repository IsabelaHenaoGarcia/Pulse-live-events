// Entidad abstracta Ticket del Model; fija la interfaz común de entradas UML.
import { Money } from '../types';
import { Seat } from './seat.entity';

export abstract class Ticket {
  // Guarda el identificador estable de la entrada.
  readonly id: string;
  // Guarda el usuario propietario de la entrada.
  readonly ownerId: string;
  // Vincula la entrada con el asiento que representa.
  readonly seat: Seat;
  // Guarda el precio base configurado por la fábrica concreta.
  protected readonly price: Money;
  // Guarda los beneficios propios del tipo concreto.
  protected readonly includedBenefits: string[];

  // Construye una entrada base para las clases concretas de fases posteriores.
  protected constructor(id: string, ownerId: string, seat: Seat, price: Money, benefits: string[]) {
    this.id = id;
    this.ownerId = ownerId;
    this.seat = seat;
    this.price = price;
    this.includedBenefits = benefits;
  }

  // Devuelve el precio base que definirá cada tipo concreto de entrada.
  abstract basePrice(): Money;

  // Devuelve los beneficios que definirá cada tipo concreto de entrada.
  abstract benefits(): string[];
}
