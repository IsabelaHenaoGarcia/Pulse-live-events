// DTO Controller; valida el evento requerido para solicitar su mapa de asientos.
import { IsNotEmpty, IsString } from 'class-validator';

export class ListSeatsQuery {
  // Exige el identificador del evento antes de delegar la consulta.
  @IsString()
  @IsNotEmpty()
  eventId!: string;
}
