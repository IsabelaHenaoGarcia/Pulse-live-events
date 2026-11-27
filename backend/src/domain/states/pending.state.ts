// State del Model; una orden pendiente puede pagarse o cancelarse.
import { DomainException } from '../domain.exception';
import { OrderState } from './order-state';
import { PaidState } from './paid.state';
import { CancelledState } from './cancelled.state';
import { Order } from '../entities/order.entity';

export class PendingState implements OrderState {
  readonly status = 'PENDING' as const;
  // Marca como pagada una orden pendiente.
  pay(_order: Order): OrderState {
    return new PaidState();
  }

  // Cancela una orden que todavía no se ha pagado.
  cancel(_order: Order): OrderState {
    return new CancelledState();
  }

  // Rechaza reembolsar una orden que aún no recibió un pago.
  refund(_order: Order): OrderState {
    throw new DomainException('No se puede reembolsar una orden pendiente.');
  }
}
