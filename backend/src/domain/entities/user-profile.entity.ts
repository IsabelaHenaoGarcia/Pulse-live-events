// Value data del Model; agrupa la información personal y organizacional del usuario.
export class UserProfile {
  // Guarda el nombre que se muestra en el perfil.
  readonly name: string;
  // Guarda el teléfono de contacto del usuario.
  readonly phone: string;
  // Guarda la organización cuando el perfil pertenece a una.
  readonly organizationName?: string;

  // Crea el perfil con organización opcional según el UML actualizado.
  constructor(name: string, phone: string, organizationName?: string) {
    this.name = name;
    this.phone = phone;
    this.organizationName = organizationName;
  }
}
