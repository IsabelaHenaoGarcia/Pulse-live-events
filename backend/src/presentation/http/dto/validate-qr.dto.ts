// DTO Controller; valida que la petición contenga un token QR.
import { IsString, MinLength } from 'class-validator';

export class ValidateQrDto {
  // Exige una cadena de token no vacía.
  @IsString()
  @MinLength(1)
  token!: string;
}
