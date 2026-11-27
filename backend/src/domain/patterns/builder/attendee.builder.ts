// Builder del Model; ensambla una cuenta asistente con permisos para comprar entradas.
// Resuelve cómo varían rol y permisos sin condicionales dentro de User o del Director.
import { randomUUID } from 'node:crypto';
import { Permission } from '../../enums/permission.enum';
import { Role } from '../../enums/role.enum';
import { UserProfile } from '../../entities/user-profile.entity';
import { User } from '../../entities/user.entity';
import { RegistrationData } from '../../types';
import { UserBuilder } from './user.builder';

export class AttendeeBuilder implements UserBuilder {
  // Conserva los datos de acceso mientras se ensambla el usuario.
  private email!: string;
  // Conserva el hash seguro recibido, no la contraseña original.
  private passwordHash!: string;
  // Conserva el perfil mientras se ensamblan los demás campos.
  private profile!: UserProfile;
  // Conserva el conjunto de permisos propio del rol asistente.
  private permissions: Set<Permission> = new Set();

  // Guarda el correo y el hash de contraseña recibidos.
  setCredentials(email: string, passwordHash: string): UserBuilder {
    this.email = email;
    this.passwordHash = passwordHash;
    return this;
  }

  // Convierte los datos de registro en un perfil del dominio.
  setProfile(data: RegistrationData): UserBuilder {
    this.profile = new UserProfile(data.name, data.phone, data.organizationName);
    return this;
  }

  // Asigna al asistente el permiso de comprar entradas.
  setPermissions(): UserBuilder {
    this.permissions = new Set([Permission.BUY_TICKET]);
    return this;
  }

  // Crea la cuenta asistente con su rol y permisos ya preparados.
  build(): User {
    return new User(randomUUID(), this.email, this.passwordHash, Role.ATTENDEE, this.profile, this.permissions);
  }
}
