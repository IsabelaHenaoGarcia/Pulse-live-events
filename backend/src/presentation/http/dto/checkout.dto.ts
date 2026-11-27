// DTO Controller; valida los datos externos que recibe el checkout.
import { ArrayMinSize, IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CheckoutDto {
  // Exige por lo menos un identificador de asiento.
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  seatIds!: string[];

  // Exige el token de pago del proveedor o de prueba.
  @IsString()
  @MinLength(1)
  paymentToken!: string;

  // Exige una clave idempotente para evitar cargos repetidos.
  @IsString()
  @MinLength(8)
  @MaxLength(255)
  idempotencyKey!: string;

  // Acepta código promocional opcional.
  @IsOptional()
  @IsString()
  coupon?: string;
}
