// Prueba de integración; comprueba retenciones reales en Redis y ventas optimistas en PostgreSQL.
import Redis from 'ioredis';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { SeatEventPublisher } from '../domain/patterns/observer/seat-event-publisher';
import { TicketType } from '../domain/enums/ticket-type.enum';
import { Seat } from '../domain/entities/seat.entity';
import { SeatService } from '../domain/services/seat.service';
import { EventRepository } from '../domain/repositories/event.repository';
import { RedisSeatHoldStore } from '../infrastructure/persistence/redis/redis-seat-hold.store';
import { PostgresSeatRepository } from '../infrastructure/persistence/postgres/postgres-seat.repository';
import { EventSchema, OrderSchema, SeatSchema, TicketSchema, UserSchema } from '../infrastructure/persistence/postgres/schemas';

describe('Seat concurrency integration', () => {
  // Abre conexiones a los servicios reales levantados por Docker Compose.
  let dataSource: DataSource | undefined;
  let redis: Redis | undefined;
  let seats: PostgresSeatRepository;
  let holds: RedisSeatHoldStore;
  let createdSeatIds: string[] = [];

  // Conecta PostgreSQL y Redis antes de ejecutar las operaciones concurrentes.
  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'postgres',
      url: process.env.TEST_DATABASE_URL ?? 'postgresql://pulse:pulse_dev_password@127.0.0.1:5432/pulse',
      entities: [EventSchema, OrderSchema, SeatSchema, TicketSchema, UserSchema],
      synchronize: true,
    });
    await dataSource.initialize();
    redis = new Redis(process.env.TEST_REDIS_URL ?? 'redis://127.0.0.1:6379');
    await redis.ping();
    seats = new PostgresSeatRepository(dataSource.getRepository(SeatSchema) as never);
    holds = new RedisSeatHoldStore(redis);
  });

  // Cierra las conexiones de prueba al terminar la suite.
  afterAll(async () => {
    if (redis && redis.status !== 'end') await redis.quit();
    if (dataSource?.isInitialized) await dataSource.destroy();
  });

  // Libera el asiento de base de datos para que el caso pueda repetirse.
  afterEach(async () => {
    for (const seatId of createdSeatIds) {
      await redis?.del(`seat:${seatId}`);
      await dataSource?.getRepository(SeatSchema).delete({ id: seatId });
    }
    createdSeatIds = [];
  });

  // Deja que cincuenta usuarios compitan y comprueba que una sola retención se guarda.
  it('allows exactly one winner among 50 simultaneous hold attempts', async () => {
    const seatId = randomUUID();
    createdSeatIds.push(seatId);
    await seats.save(new Seat(seatId, 'A', 1, 1, TicketType.GENERAL, randomUUID()));
    const events: EventRepository = {
      findById: async () => { throw new Error('No se usa en esta prueba.'); },
      findAll: async () => [],
      save: async () => undefined,
    };
    const service = new SeatService(seats, holds, new SeatEventPublisher(), events, 30_000);
    const attempts = await Promise.allSettled(
      Array.from({ length: 50 }, (_, index) => service.holdSeat(seatId, `user-${index}`)),
    );
    const winners = attempts.filter((attempt) => attempt.status === 'fulfilled');
    const persistedSeat = await seats.findById(seatId);
    expect(winners).toHaveLength(1);
    expect(persistedSeat.getStatus()).toBe('HELD');
  });

  // Comprueba que dos objetos con la misma versión no pueden confirmar dos ventas.
  it('allows exactly one optimistic sale from two stale copies', async () => {
    const seatId = randomUUID();
    createdSeatIds.push(seatId);
    const seat = new Seat(seatId, 'B', 2, 1, TicketType.VIP, randomUUID());
    seat.hold('buyer-1');
    await seats.save(seat);
    const first = await seats.findById(seatId);
    const second = await seats.findById(seatId);
    first.sell('buyer-1');
    second.sell('buyer-1');
    const sales = await Promise.allSettled([seats.save(first), seats.save(second)]);
    expect(sales.filter((sale) => sale.status === 'fulfilled')).toHaveLength(1);
    expect((await seats.findById(seatId)).getStatus()).toBe('SOLD');
  });
});
