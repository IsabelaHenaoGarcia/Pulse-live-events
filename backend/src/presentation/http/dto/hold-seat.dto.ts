// DTO Controller; valida quién solicita retener temporalmente el asiento.
import { IsString, MinLength } from 'class-validator';

export class HoldSeatDto {
  // Exige un identificador de usuario no vacío para la retención.
  @IsString()
  @MinLength(1)
  userId!: string;
}
