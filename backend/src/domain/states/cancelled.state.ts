// State del Model; una orden cancelada es terminal y no admite más operaciones.
import { DomainException } from '../domain.exception';
import { OrderState } from './order-state';
import { Order } from '../entities/order.entity';

export class CancelledState implements OrderState {
  readonly status = 'CANCELLED' as const;
  // Rechaza pagar una orden cancelada.
  pay(_order: Order): OrderState {
    throw new DomainException('No se puede pagar una orden cancelada.');
  }

  // Rechaza cancelar de nuevo una orden ya cancelada.
  cancel(_order: Order): OrderState {
    throw new DomainException('La orden ya está cancelada.');
  }

  // Rechaza reembolsar una orden que nunca fue pagada.
  refund(_order: Order): OrderState {
    throw new DomainException('No se puede reembolsar una orden cancelada.');
  }
}
