// State del Model; una orden reembolsada es terminal.
import { DomainException } from '../domain.exception';
import { OrderState } from './order-state';
import { Order } from '../entities/order.entity';

export class RefundedState implements OrderState {
  readonly status = 'REFUNDED' as const;
  // Rechaza volver a pagar una orden reembolsada.
  pay(_order: Order): OrderState {
    throw new DomainException('No se puede pagar una orden reembolsada.');
  }

  // Rechaza cancelar una orden que ya fue reembolsada.
  cancel(_order: Order): OrderState {
    throw new DomainException('No se puede cancelar una orden reembolsada.');
  }

  // Rechaza emitir más de un reembolso para la misma orden.
  refund(_order: Order): OrderState {
    throw new DomainException('La orden ya fue reembolsada.');
  }
}
