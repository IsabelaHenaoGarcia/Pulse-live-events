// State del Model; una orden pagada solo permite solicitar su reembolso.
import { DomainException } from '../domain.exception';
import { OrderState } from './order-state';
import { RefundedState } from './refunded.state';
import { Order } from '../entities/order.entity';

export class PaidState implements OrderState {
  readonly status = 'PAID' as const;
  // Rechaza pagar de nuevo una orden ya pagada.
  pay(_order: Order): OrderState {
    throw new DomainException('La orden ya fue pagada.');
  }

  // Rechaza cancelar directamente una orden pagada; se debe reembolsar.
  cancel(_order: Order): OrderState {
    throw new DomainException('No se puede cancelar una orden pagada.');
  }

  // Cambia el estado para registrar el reembolso del pago.
  refund(_order: Order): OrderState {
    return new RefundedState();
  }
}
