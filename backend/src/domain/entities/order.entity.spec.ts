// Pruebas unitarias del Model; comprueban las transiciones válidas e inválidas de Order.
import { DomainException } from '../domain.exception';
import { Order } from './order.entity';

// Crea una orden pendiente con datos simples para las pruebas.
function createOrder(): Order {
  return new Order('order-1', 'user-1', 100);
}

describe('Order state transitions', () => {
  // Verifica pay, cancel y refund en los cuatro estados sin omitir combinaciones.
  it.each([
    { state: 'pending', method: 'pay', allowed: true, prepare: (_order: Order) => undefined, run: (order: Order) => order.pay() },
    { state: 'pending', method: 'cancel', allowed: true, prepare: (_order: Order) => undefined, run: (order: Order) => order.cancel() },
    { state: 'pending', method: 'refund', allowed: false, prepare: (_order: Order) => undefined, run: (order: Order) => order.refund() },
    { state: 'paid', method: 'pay', allowed: false, prepare: (order: Order) => order.pay(), run: (order: Order) => order.pay() },
    { state: 'paid', method: 'cancel', allowed: false, prepare: (order: Order) => order.pay(), run: (order: Order) => order.cancel() },
    { state: 'paid', method: 'refund', allowed: true, prepare: (order: Order) => order.pay(), run: (order: Order) => order.refund() },
    { state: 'cancelled', method: 'pay', allowed: false, prepare: (order: Order) => order.cancel(), run: (order: Order) => order.pay() },
    { state: 'cancelled', method: 'cancel', allowed: false, prepare: (order: Order) => order.cancel(), run: (order: Order) => order.cancel() },
    { state: 'cancelled', method: 'refund', allowed: false, prepare: (order: Order) => order.cancel(), run: (order: Order) => order.refund() },
    { state: 'refunded', method: 'pay', allowed: false, prepare: (order: Order) => { order.pay(); order.refund(); }, run: (order: Order) => order.pay() },
    { state: 'refunded', method: 'cancel', allowed: false, prepare: (order: Order) => { order.pay(); order.refund(); }, run: (order: Order) => order.cancel() },
    { state: 'refunded', method: 'refund', allowed: false, prepare: (order: Order) => { order.pay(); order.refund(); }, run: (order: Order) => order.refund() },
  ])('$state state handles $method (allowed: $allowed)', ({ allowed, prepare, run }) => {
    const order = createOrder();
    prepare(order);
    if (allowed) expect(() => run(order)).not.toThrow();
    else expect(() => run(order)).toThrow(DomainException);
  });
});
