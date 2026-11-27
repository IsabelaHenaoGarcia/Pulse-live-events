// DTO Controller; valida las credenciales requeridas para iniciar sesión.
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  // Comprueba que el correo tenga un formato aceptable.
  @IsEmail()
  email!: string;

  // Comprueba que llegue una contraseña no vacía.
  @IsString()
  @MinLength(1)
  password!: string;
}
