// State del Model: cada estado de orden valida sus propias transiciones.
import { Order } from '../entities/order.entity';

export type OrderStatus = 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED';

// Declara las operaciones disponibles para los estados de una orden.
export interface OrderState {
  readonly status: OrderStatus;
  pay(order: Order): OrderState;
  cancel(order: Order): OrderState;
  refund(order: Order): OrderState;
}
