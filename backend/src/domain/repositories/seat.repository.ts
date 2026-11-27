// Puerto del Model; declara las operaciones de asiento sin depender de TypeORM.
export interface SeatRepository {
  // Busca un asiento o falla si el identificador no existe.
  findById(id: string): Promise<import('../entities/seat.entity').Seat>;
  // Devuelve los asientos de un evento.
  findByEvent(eventId: string): Promise<import('../entities/seat.entity').Seat[]>;
  // Guarda un asiento aplicando control de concurrencia en la implementación.
  save(seat: import('../entities/seat.entity').Seat): Promise<void>;
}
