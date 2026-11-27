// Entidad User del Model; representa identidad, correo y rol de una cuenta.
import { Role } from '../enums/role.enum';
import { Permission } from '../enums/permission.enum';
import { UserProfile } from './user-profile.entity';

export class User {
  // Guarda el identificador estable de la cuenta.
  readonly id: string;
  // Guarda el correo de inicio de sesión de la cuenta.
  readonly email: string;
  // Guarda solo el hash seguro, nunca la contraseña original.
  readonly passwordHash: string;
  // Guarda el rol de la cuenta según el UML.
  readonly role: Role;
  // Guarda los datos personales y de organización de la cuenta.
  readonly profile: UserProfile;
  // Guarda los permisos concedidos a la cuenta.
  readonly permissions: Set<Permission>;

  // Construye una cuenta con los campos de dominio definidos en el diagrama.
  constructor(id: string, email: string, passwordHash: string, role: Role, profile: UserProfile, permissions: Set<Permission>) {
    this.id = id;
    this.email = email;
    this.passwordHash = passwordHash;
    this.role = role;
    this.profile = profile;
    this.permissions = permissions;
  }
}
