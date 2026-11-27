// Entidad Event del Model; representa los datos básicos de un evento PULSE.
import { DateTime } from '../types';

export class Event {
  // Guarda el identificador estable del evento.
  readonly id: string;
  // Guarda el nombre visible del evento.
  readonly name: string;
  // Guarda la fecha y hora de inicio.
  readonly date: DateTime;
  // Guarda el lugar donde sucede el evento.
  readonly venue: string;

  // Crea un evento con sus datos definidos en el UML.
  constructor(id: string, name: string, date: DateTime, venue: string) {
    this.id = id;
    this.name = name;
    this.date = date;
    this.venue = venue;
  }
}
