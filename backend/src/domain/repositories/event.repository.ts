// Puerto del Model; define el acceso a eventos sin acoplarse a PostgreSQL.
export interface EventRepository {
  // Busca un evento o falla si no existe.
  findById(id: string): Promise<import('../entities/event.entity').Event>;
  // Devuelve todos los eventos registrados.
  findAll(): Promise<import('../entities/event.entity').Event[]>;
  // Guarda un evento en el almacenamiento configurado.
  save(event: import('../entities/event.entity').Event): Promise<void>;
}
