// Adaptador PostgreSQL del Model; implementa el puerto EventRepository.
// Mapea filas del esquema de persistencia a entidades de dominio simples.
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../../domain/domain.exception';
import { Event } from '../../../domain/entities/event.entity';
import { EventRepository } from '../../../domain/repositories/event.repository';
import { EventSchema } from './schemas';

type EventRow = { id: string; name: string; date: Date; venue: string };

export class PostgresEventRepository implements EventRepository {
  // Recibe el repositorio TypeORM asociado al esquema de eventos.
  constructor(@InjectRepository(EventSchema) private readonly rows: Repository<EventRow>) {}

  // Devuelve un evento o informa que no existe.
  async findById(id: string): Promise<Event> {
    const row = await this.rows.findOneBy({ id });
    if (!row) throw new DomainException(`No existe el evento ${id}.`, 'NOT_FOUND');
    return new Event(row.id, row.name, row.date, row.venue);
  }

  // Devuelve todos los eventos para listados y procesos de mantenimiento.
  async findAll(): Promise<Event[]> {
    const rows = await this.rows.find();
    return rows.map((row) => new Event(row.id, row.name, row.date, row.venue));
  }

  // Inserta o actualiza el evento recibido.
  async save(event: Event): Promise<void> {
    await this.rows.save({ id: event.id, name: event.name, date: event.date, venue: event.venue });
  }
}
