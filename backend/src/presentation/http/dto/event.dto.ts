// DTO Controller; valida los datos públicos de un evento antes de publicarlo.
import { IsDateString, IsString, MinLength } from 'class-validator';

export class EventDto {
  // Exige un nombre para el evento.
  @IsString()
  @MinLength(1)
  name!: string;

  // Exige una fecha representada en formato ISO.
  @IsDateString()
  date!: string;

  // Exige el lugar del evento.
  @IsString()
  @MinLength(1)
  venue!: string;
}
