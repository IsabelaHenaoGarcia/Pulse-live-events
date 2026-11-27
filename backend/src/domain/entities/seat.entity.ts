// Entidad Seat del Model; mantiene sus datos y delega cambios al patrón State.
import { TicketType } from '../enums/ticket-type.enum';
import { SeatState } from '../states/seat-state';
import { AvailableState } from '../states/available.state';
import { SeatStatus } from '../types';

export class Seat {
  // Guarda el identificador estable del asiento.
  readonly id: string;
  // Guarda la sección indicada en el mapa del recinto.
  readonly section: string;
  // Guarda el número de fila del asiento.
  readonly row: number;
  // Guarda el número del asiento dentro de la fila.
  readonly number: number;
  // Guarda la categoría de entrada asociada al asiento.
  readonly tier: TicketType;
  // Vincula el asiento con el evento que contiene su mapa.
  readonly eventId: string | null;
  // Conserva al comprador temporal mientras el asiento está retenido.
  private holderId: string | null = null;
  // Mantiene el comportamiento actual sin preguntar por el nombre del estado.
  private state: SeatState = new AvailableState();

  // Construye el asiento con su ubicación y categoría UML.
  constructor(id: string, section: string, row: number, number: number, tier: TicketType, eventId: string | null = null) {
    this.id = id;
    this.section = section;
    this.row = row;
    this.number = number;
    this.tier = tier;
    this.eventId = eventId;
  }

  // Devuelve el usuario que retiene el asiento o null si no hay retención.
  getHolderId(): string | null {
    return this.holderId;
  }

  // Informa el estado para persistencia y publicación sin exponer la clase concreta.
  getStatus(): SeatStatus {
    return this.state.status;
  }

  // Retiene el asiento para un usuario si su estado actual lo permite.
  hold(userId: string): void {
    this.state = this.state.hold(this, userId);
  }

  // Libera el asiento si su estado actual permite volverlo disponible.
  release(): void {
    this.state = this.state.release(this);
  }

  // Vende el asiento si el usuario coincide con su retención y el estado lo permite.
  sell(userId: string): void {
    this.state = this.state.sell(this, userId);
  }

  // Libera una retención temporal y devuelve si realmente venció una retención.
  expireHold(): boolean {
    const nextState = this.state.expire(this);
    if (nextState === null) return false;
    this.state = nextState;
    return true;
  }

  // Registra el titular temporal; lo usa el comportamiento de los estados.
  assignHolder(userId: string): void {
    this.holderId = userId;
  }

  // Elimina el titular temporal al liberar o vender el asiento.
  clearHolder(): void {
    this.holderId = null;
  }
}
