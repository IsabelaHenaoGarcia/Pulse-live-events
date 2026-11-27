// Director del Model; ejecuta los pasos de construcción para los tres roles registrados.
// Recibe la interfaz UserBuilder para coordinar el proceso sin construir usuarios directamente.
import { User } from '../../entities/user.entity';
import { RegistrationData } from '../../types';
import { UserBuilder } from './user.builder';

export class UserDirector {
  // Conserva el builder asignado a cuentas asistentes.
  private readonly attendeeBuilder: UserBuilder;
  // Conserva el builder asignado a cuentas organizadoras.
  private readonly organizerBuilder: UserBuilder;
  // Conserva el builder asignado a cuentas del personal.
  private readonly staffBuilder: UserBuilder;

  // Recibe los constructores por interfaz para mantener bajo el acoplamiento.
  constructor(attendeeBuilder: UserBuilder, organizerBuilder: UserBuilder, staffBuilder: UserBuilder) {
    this.attendeeBuilder = attendeeBuilder;
    this.organizerBuilder = organizerBuilder;
    this.staffBuilder = staffBuilder;
  }

  // Construye una cuenta asistente desde sus datos de registro.
  createAttendee(data: RegistrationData): User {
    return this.attendeeBuilder
      .setCredentials(data.email, data.passwordHash)
      .setProfile(data)
      .setPermissions()
      .build();
  }

  // Construye una cuenta organizadora desde sus datos de registro.
  createOrganizer(data: RegistrationData): User {
    return this.organizerBuilder
      .setCredentials(data.email, data.passwordHash)
      .setProfile(data)
      .setPermissions()
      .build();
  }

  // Construye una cuenta del personal desde sus datos de registro.
  createStaff(data: RegistrationData): User {
    return this.staffBuilder
      .setCredentials(data.email, data.passwordHash)
      .setProfile(data)
      .setPermissions()
      .build();
  }
}
