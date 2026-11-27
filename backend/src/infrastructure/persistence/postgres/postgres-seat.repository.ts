// Adaptador PostgreSQL del Model; implementa el puerto SeatRepository con versión optimista.
// La actualización compara versión y estado en la base para impedir ventas duplicadas.
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { DomainException } from '../../../domain/domain.exception';
import { Seat } from '../../../domain/entities/seat.entity';
import { TicketType } from '../../../domain/enums/ticket-type.enum';
import { SeatStatus } from '../../../domain/types';
import { SeatRepository } from '../../../domain/repositories/seat.repository';
import { SeatSchema } from './schemas';

type SeatRow = {
  id: string; eventId: string; section: string; row: number; number: number;
  tier: TicketType; status: SeatStatus; holderId: string | null; version: number;
};

export class PostgresSeatRepository implements SeatRepository {
  // Guarda la versión que cada objeto leyó para detectar escrituras atrasadas.
  private readonly versions = new WeakMap<Seat, number>();

  // Recibe el repositorio TypeORM asociado al esquema de asientos.
  constructor(@InjectRepository(SeatSchema) private readonly rows: Repository<SeatRow>) {}

  // Devuelve el asiento hidratado o informa que no se encontró.
  async findById(id: string): Promise<Seat> {
    const row = await this.rows.findOneBy({ id });
    if (!row) throw new DomainException(`No existe el asiento ${id}.`, 'NOT_FOUND');
    return this.toDomain(row);
  }

  // Devuelve los asientos del evento indicado.
  async findByEvent(eventId: string): Promise<Seat[]> {
    const rows = await this.rows.findBy({ eventId });
    return rows.map((row) => this.toDomain(row));
  }

  // Inserta un asiento nuevo o actualiza uno existente con comparación de versión.
  async save(seat: Seat): Promise<void> {
    if (!seat.eventId) throw new DomainException('El asiento debe pertenecer a un evento.');
    const values = this.toRow(seat);
    const expectedVersion = this.versions.get(seat);
    if (expectedVersion === undefined) {
      await this.rows.insert({ ...values, version: 1 });
      this.versions.set(seat, 1);
      return;
    }
    const result = await this.rows.createQueryBuilder()
      .update(SeatSchema)
      .set({ ...values, version: expectedVersion + 1 } as QueryDeepPartialEntity<SeatRow>)
      .where('id = :id AND version = :version AND status <> :sold', {
        id: seat.id,
        version: expectedVersion,
        sold: 'SOLD',
      })
      .execute();
    if (result.affected !== 1) {
      throw new DomainException('El asiento cambió durante la operación.', 'CONCURRENT_MODIFICATION');
    }
    this.versions.set(seat, expectedVersion + 1);
  }

  // Convierte una fila PostgreSQL en entidad y restaura su comportamiento State.
  private toDomain(row: SeatRow): Seat {
    const seat = new Seat(row.id, row.section, row.row, row.number, row.tier, row.eventId);
    const restoreState: Record<SeatStatus, (item: Seat) => void> = {
      AVAILABLE: () => undefined,
      HELD: (item) => item.hold(row.holderId ?? ''),
      SOLD: (item) => { item.hold('persisted-seat'); item.sell('persisted-seat'); },
    };
    restoreState[row.status](seat);
    this.versions.set(seat, row.version);
    return seat;
  }

  // Prepara los campos de dominio que se escriben en la fila.
  private toRow(seat: Seat): Omit<SeatRow, 'version'> {
    return {
      id: seat.id,
      eventId: seat.eventId ?? '',
      section: seat.section,
      row: seat.row,
      number: seat.number,
      tier: seat.tier,
      status: seat.getStatus(),
      holderId: seat.getHolderId(),
    };
  }
}
