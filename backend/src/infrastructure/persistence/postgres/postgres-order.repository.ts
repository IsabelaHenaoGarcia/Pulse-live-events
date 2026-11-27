// Adaptador PostgreSQL del Model; implementa OrderRepository con comparación de versión.
// Una orden atrasada no puede sobrescribir un pago o reembolso más reciente.
import { Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../../domain/domain.exception';
import { Order } from '../../../domain/entities/order.entity';
import { OrderStatus } from '../../../domain/states/order-state';
import { OrderRepository } from '../../../domain/repositories/order.repository';
import { SeatRepository } from '../../../domain/repositories/seat.repository';
import { DOMAIN_TOKENS } from '../../../domain/tokens';
import { TicketType } from '../../../domain/enums/ticket-type.enum';
import { Ticket } from '../../../domain/entities/ticket.entity';
import { GeneralTicket } from '../../../domain/entities/general-ticket.entity';
import { VipTicket } from '../../../domain/entities/vip-ticket.entity';
import { BoxTicket } from '../../../domain/entities/box-ticket.entity';
import { OrderSchema, TicketSchema } from './schemas';

type OrderRow = { id: string; userId: string; total: number; status: OrderStatus; version: number };
type TicketRow = { id: string; ownerId: string; seatId: string; orderId: string; ticketType: TicketType; basePrice: number | string; benefits: string[] };

export class PostgresOrderRepository implements OrderRepository {
  // Recuerda la versión que leyó cada objeto de orden.
  private readonly versions = new WeakMap<Order, number>();

  // Recibe el repositorio TypeORM asociado al esquema de órdenes.
  constructor(
    @InjectRepository(OrderSchema) private readonly rows: Repository<OrderRow>,
    @Inject(DOMAIN_TOKENS.seatRepository) private readonly seats: SeatRepository,
  ) {}

  // Busca una orden y restaura su estado del dominio.
  async findById(id: string): Promise<Order> {
    const row = await this.rows.findOneBy({ id });
    if (!row) throw new DomainException(`No existe la orden ${id}.`, 'NOT_FOUND');
    const ticketRows = await this.rows.manager.getRepository(TicketSchema).findBy({ orderId: row.id });
    const tickets = await Promise.all(ticketRows.map(async (ticketRow: TicketRow) => {
      const seat = await this.seats.findById(ticketRow.seatId);
      const restoreTicket: Record<TicketType, (stored: TicketRow) => Ticket> = {
        GENERAL: (stored) => new GeneralTicket(stored.id, stored.ownerId, seat, Number(stored.basePrice), stored.benefits),
        VIP: (stored) => new VipTicket(stored.id, stored.ownerId, seat, Number(stored.basePrice), stored.benefits),
        BOX: (stored) => new BoxTicket(stored.id, stored.ownerId, seat, Number(stored.basePrice), stored.benefits),
      };
      return restoreTicket[ticketRow.ticketType](ticketRow);
    }));
    const order = new Order(row.id, row.userId, Number(row.total), tickets);
    const restoreState: Record<OrderStatus, (item: Order) => void> = {
      PENDING: () => undefined,
      PAID: (item) => item.pay(),
      CANCELLED: (item) => item.cancel(),
      REFUNDED: (item) => { item.pay(); item.refund(); },
    };
    restoreState[row.status](order);
    this.versions.set(order, row.version);
    return order;
  }

  // Inserta una orden nueva o actualiza la versión que el objeto había leído.
  async save(order: Order): Promise<void> {
    const expectedVersion = this.versions.get(order);
    const values: Pick<OrderRow, 'id' | 'userId' | 'total' | 'status'> = {
      id: order.id, userId: order.userId, total: order.total, status: order.getStatus(),
    };
    if (expectedVersion === undefined) {
      await this.rows.manager.transaction(async (manager) => {
        await manager.getRepository(OrderSchema).insert({ ...values, version: 1 });
        const tickets = order.tickets.map((ticket) => ({
          id: ticket.id,
          ownerId: ticket.ownerId,
          seatId: ticket.seat.id,
          orderId: order.id,
          ticketType: ticket.seat.tier,
          basePrice: ticket.basePrice(),
          benefits: ticket.benefits(),
        }));
        if (tickets.length > 0) await manager.getRepository(TicketSchema).insert(tickets);
      });
      this.versions.set(order, 1);
      return;
    }
    const result = await this.rows.createQueryBuilder()
      .update(OrderSchema)
      .set({ ...values, version: expectedVersion + 1 })
      .where('id = :id AND version = :version', { id: order.id, version: expectedVersion })
      .execute();
    if (result.affected !== 1) {
      throw new DomainException('La orden cambió durante la operación.', 'CONCURRENT_MODIFICATION');
    }
    this.versions.set(order, expectedVersion + 1);
  }
}
