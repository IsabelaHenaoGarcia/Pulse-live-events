// Servicio del Model; registra cuentas con bcrypt y autentica sesiones con JWT.
// Construye roles mediante UserDirector en vez de ramificar por tipo de usuario.
import { Inject } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import { DomainException } from '../domain.exception';
import { Role } from '../enums/role.enum';
import { User } from '../entities/user.entity';
import { UserDirector } from '../patterns/builder/user.director';
import { UserRepository } from '../repositories/user.repository';
import { RegistrationData, RegistrationRequest, Token } from '../types';
import { DOMAIN_TOKENS } from '../tokens';

export class UserService {
  // Guarda los constructores de usuario indexados por rol.
  private readonly builders: ReadonlyMap<Role, (data: RegistrationData) => User>;

  // Recibe el puerto de usuarios, el Director y la clave privada para firmar JWT.
  constructor(
    @Inject(DOMAIN_TOKENS.userRepository) private readonly users: UserRepository,
    director: UserDirector,
    @Inject(DOMAIN_TOKENS.jwtSecret) private readonly jwtSecret: string,
  ) {
    if (!jwtSecret) throw new Error('JWT_SECRET debe estar configurado.');
    this.builders = new Map([
      [Role.ATTENDEE, (data) => director.createAttendee(data)],
      [Role.ORGANIZER, (data) => director.createOrganizer(data)],
      [Role.STAFF, (data) => director.createStaff(data)],
    ]);
  }

  // Protege la contraseña con bcrypt, construye el rol y guarda la cuenta.
  async register(role: Role, request: RegistrationRequest): Promise<User> {
    const builder = this.builders.get(role);
    if (!builder) throw new DomainException('El rol no está permitido.', 'INVALID_ROLE');
    const passwordHash = await bcrypt.hash(request.password, 12);
    const data: RegistrationData = {
      email: request.email,
      passwordHash,
      name: request.name,
      phone: request.phone,
      organizationName: request.organizationName,
    };
    const user = builder(data);
    await this.users.save(user);
    return user;
  }

  // Compara la contraseña con bcrypt y devuelve un JWT firmado para la sesión.
  async authenticate(email: string, password: string): Promise<Token> {
    const user = await this.users.findByEmail(email);
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) throw new DomainException('Credenciales incorrectas.', 'AUTHENTICATION_FAILED');
    const issuedAt = Math.floor(Date.now() / 1000);
    const header = this.encode({ alg: 'HS256', typ: 'JWT' });
    const payload = this.encode({ sub: user.id, email: user.email, role: user.role, iat: issuedAt, exp: issuedAt + 3600 });
    const message = `${header}.${payload}`;
    const signature = createHmac('sha256', this.jwtSecret).update(message).digest('base64url');
    return `${message}.${signature}`;
  }

  // Serializa un objeto JWT en Base64 URL seguro.
  private encode(value: object): string {
    return Buffer.from(JSON.stringify(value)).toString('base64url');
  }
}
