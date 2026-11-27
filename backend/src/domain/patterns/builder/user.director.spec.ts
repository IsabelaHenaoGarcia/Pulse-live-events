// Pruebas unitarias del Builder; verifican datos, roles y permisos de las tres cuentas.
import { Permission } from '../../enums/permission.enum';
import { Role } from '../../enums/role.enum';
import { User } from '../../entities/user.entity';
import { RegistrationData } from '../../types';
import { AttendeeBuilder } from './attendee.builder';
import { OrganizerBuilder } from './organizer.builder';
import { StaffBuilder } from './staff.builder';
import { UserDirector } from './user.director';

// Prepara datos comunes de registro, con el hash ya generado por la capa de servicio.
function createRegistrationData(): RegistrationData {
  return {
    email: 'person@example.com',
    passwordHash: 'bcrypt-hash',
    name: 'Alex Rivera',
    phone: '+570000000000',
    organizationName: 'PULSE Org',
  };
}

// Construye un Director con una implementación concreta para cada rol.
function createDirector(): UserDirector {
  return new UserDirector(new AttendeeBuilder(), new OrganizerBuilder(), new StaffBuilder());
}

describe('UserDirector and role builders', () => {
  // Comprueba que el builder de asistente conserva los datos y concede BUY_TICKET.
  it('builds an attendee with ticket purchase permission', () => {
    const user = createDirector().createAttendee(createRegistrationData());
    expect(user).toBeInstanceOf(User);
    expect(user.role).toBe(Role.ATTENDEE);
    expect(user.permissions).toEqual(new Set([Permission.BUY_TICKET]));
    expect(user.passwordHash).toBe('bcrypt-hash');
    expect(user.profile.name).toBe('Alex Rivera');
    expect(user.profile.organizationName).toBe('PULSE Org');
  });

  // Comprueba que el builder organizador concede solo sus permisos de gestión.
  it('builds an organizer with event and metrics permissions', () => {
    const user = createDirector().createOrganizer(createRegistrationData());
    expect(user.role).toBe(Role.ORGANIZER);
    expect(user.permissions).toEqual(new Set([Permission.CREATE_EVENT, Permission.VIEW_METRICS]));
  });

  // Comprueba que el builder staff concede permiso para validar QR.
  it('builds staff with QR validation permission', () => {
    const user = createDirector().createStaff(createRegistrationData());
    expect(user.role).toBe(Role.STAFF);
    expect(user.permissions).toEqual(new Set([Permission.VALIDATE_QR]));
  });

  // Comprueba que organizationName puede faltar en un perfil personal.
  it('builds a profile without an organization when none is supplied', () => {
    const data = createRegistrationData();
    delete data.organizationName;
    const user = createDirector().createAttendee(data);
    expect(user.profile.organizationName).toBeUndefined();
  });
});
