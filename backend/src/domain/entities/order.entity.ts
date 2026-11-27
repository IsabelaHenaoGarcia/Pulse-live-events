// Entidad Order del Model; aplica cambios de estado sin condicionales por estado.
import { Money } from '../types';
import { OrderState } from '../states/order-state';
import { PendingState } from '../states/pending.state';
import { Ticket } from './ticket.entity';
import { OrderStatus } from '../states/order-state';

export class Order {
  // Guarda el identificador estable de la orden.
  readonly id: string;
  // Guarda el identificador de quien hizo la compra.
  readonly userId: string;
  // Guarda el total acordado para esta orden.
  readonly total: Money;
  // Agrupa las entradas que forman parte de la compra.
  readonly tickets: readonly Ticket[];
  // Mantiene el comportamiento actual de la orden.
  private state: OrderState = new PendingState();

  // Crea una orden con los datos indicados en el UML.
  constructor(id: string, userId: string, total: Money, tickets: Ticket[] = []) {
    this.id = id;
    this.userId = userId;
    this.total = total;
    this.tickets = [...tickets];
  }

  // Informa el estado de la orden para almacenarlo sin exponer la clase concreta.
  getStatus(): OrderStatus {
    return this.state.status;
  }

  // Marca como pagada la orden si el estado actual lo permite.
  pay(): void {
    this.state = this.state.pay(this);
  }

  // Cancela la orden si el estado actual permite hacerlo.
  cancel(): void {
    this.state = this.state.cancel(this);
  }

  // Registra el reembolso si el estado actual permite hacerlo.
  refund(): void {
    this.state = this.state.refund(this);
  }
}
