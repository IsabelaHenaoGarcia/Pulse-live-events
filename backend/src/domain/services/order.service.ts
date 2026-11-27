// Servicio del Model; crea y transiciona órdenes usando el puerto de persistencia.
// Las reglas de estado siguen dentro de Order, no en este servicio.
import { Inject } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DomainException } from '../domain.exception';
import { Order } from '../entities/order.entity';
import { Ticket } from '../entities/ticket.entity';
import { OrderRepository } from '../repositories/order.repository';
import { Money } from '../types';
import { DOMAIN_TOKENS } from '../tokens';

export class OrderService {
  // Recibe el puerto que guarda y carga órdenes.
  constructor(@Inject(DOMAIN_TOKENS.orderRepository) private readonly orders: OrderRepository) {}

  // Crea una orden pendiente con sus entradas y total calculado.
  async create(userId: string, tickets: Ticket[], total: Money): Promise<Order> {
    if (tickets.length === 0) throw new DomainException('Una orden debe incluir al menos una entrada.');
    const order = new Order(randomUUID(), userId, total, tickets);
    await this.orders.save(order);
    return order;
  }

  // Paga la orden encontrada si su estado permite el cambio.
  async markPaid(orderId: string): Promise<void> {
    const order = await this.orders.findById(orderId);
    order.pay();
    await this.orders.save(order);
  }

  // Cancela la orden encontrada si su estado permite el cambio.
  async cancel(orderId: string): Promise<void> {
    const order = await this.orders.findById(orderId);
    order.cancel();
    await this.orders.save(order);
  }

  // Reembolsa la orden encontrada si su estado permite el cambio.
  async refund(orderId: string): Promise<void> {
    const order = await this.orders.findById(orderId);
    order.refund();
    await this.orders.save(order);
  }
}
