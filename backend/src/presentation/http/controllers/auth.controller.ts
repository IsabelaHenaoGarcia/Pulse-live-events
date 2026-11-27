// Controller HTTP; valida y delega registro o autenticación al UserService.
// No importa repositorios ni implementa reglas de contraseñas o roles.
import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '../../../domain/enums/role.enum';
import { UserService } from '../../../domain/services/user.service';
import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  // Recibe el servicio de cuentas por inyección de NestJS.
  constructor(private readonly users: UserService) {}

  // Registra una cuenta con los datos validados del DTO.
  @Post('register')
  register(@Body() body: RegisterDto) {
    return this.users.register(body.role as Role, body).then((user) => ({
      id: user.id,
      email: user.email,
      role: user.role,
      profile: user.profile,
      permissions: [...user.permissions],
    }));
  }

  // Devuelve el token de acceso para las credenciales recibidas.
  @Post('login')
  login(@Body() body: LoginDto) {
    return this.users.authenticate(body.email, body.password).then((accessToken) => ({ accessToken }));
  }
}
