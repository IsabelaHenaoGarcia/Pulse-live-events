// DTO Controller; valida los datos de registro antes de delegarlos a UserService.
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '../../../domain/enums/role.enum';

export class RegisterDto {
  // Valida correo con formato estándar.
  @IsEmail()
  email!: string;

  // Exige una contraseña con longitud mínima.
  @IsString()
  @MinLength(10)
  password!: string;

  // Limita roles a los valores definidos por el dominio.
  @IsEnum(Role)
  role!: Role;

  // Valida el nombre de perfil.
  @IsString()
  @MinLength(1)
  name!: string;

  // Valida un teléfono no vacío.
  @IsString()
  @MinLength(5)
  phone!: string;

  // Acepta organización solo cuando el usuario la proporciona.
  @IsOptional()
  @IsString()
  organizationName?: string;
}
