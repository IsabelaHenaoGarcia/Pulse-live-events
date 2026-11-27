// Builder del Model; ensambla una cuenta del personal con permiso de validar QR.
// El rol determina permisos por polimorfismo y no mediante una selección condicional.
import { randomUUID } from 'node:crypto';
import { Permission } from '../../enums/permission.enum';
import { Role } from '../../enums/role.enum';
import { UserProfile } from '../../entities/user-profile.entity';
import { User } from '../../entities/user.entity';
import { RegistrationData } from '../../types';
import { UserBuilder } from './user.builder';

export class StaffBuilder implements UserBuilder {
  // Conserva los datos de acceso mientras se ensambla el usuario.
  private email!: string;
  // Conserva el hash seguro recibido, no la contraseña original.
  private passwordHash!: string;
  // Conserva el perfil mientras se ensamblan los demás campos.
  private profile!: UserProfile;
  // Conserva el conjunto de permisos propio del rol staff.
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

  // Asigna al personal el permiso de validar códigos QR.
  setPermissions(): UserBuilder {
    this.permissions = new Set([Permission.VALIDATE_QR]);
    return this;
  }

  // Crea la cuenta del personal con su rol y permisos ya preparados.
  build(): User {
    return new User(randomUUID(), this.email, this.passwordHash, Role.STAFF, this.profile, this.permissions);
  }
}
