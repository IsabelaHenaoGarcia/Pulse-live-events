// Puerto del Model; define la búsqueda y guardado de usuarios sin conocer PostgreSQL.
export interface UserRepository {
  // Busca una cuenta por correo o falla si no existe.
  findByEmail(email: string): Promise<import('../entities/user.entity').User>;
  // Guarda una cuenta en el almacenamiento configurado.
  save(user: import('../entities/user.entity').User): Promise<void>;
}
