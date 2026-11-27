// Builder del Model; permite ensamblar usuarios por pasos sin constructores largos.
// La interfaz deja que el Director cambie de builder sin depender de clases concretas.
import { User } from '../../entities/user.entity';
import { RegistrationData } from '../../types';

export interface UserBuilder {
  // Guarda correo y hash de contraseña para la cuenta en construcción.
  setCredentials(email: string, passwordHash: string): UserBuilder;
  // Guarda el perfil recibido para la cuenta en construcción.
  setProfile(data: RegistrationData): UserBuilder;
  // Asigna los permisos propios del rol que implementa el builder.
  setPermissions(): UserBuilder;
  // Devuelve el usuario completo con los datos reunidos por los pasos previos.
  build(): User;
}
