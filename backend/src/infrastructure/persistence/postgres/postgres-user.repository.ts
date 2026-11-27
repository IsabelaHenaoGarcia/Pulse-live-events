// Adaptador PostgreSQL del Model; implementa UserRepository y conserva perfiles como JSON.
// El dominio recibe objetos tipados y no conoce columnas ni consultas SQL.
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../../domain/domain.exception';
import { User } from '../../../domain/entities/user.entity';
import { UserProfile } from '../../../domain/entities/user-profile.entity';
import { Permission } from '../../../domain/enums/permission.enum';
import { Role } from '../../../domain/enums/role.enum';
import { UserRepository } from '../../../domain/repositories/user.repository';
import { UserSchema } from './schemas';

type UserRow = {
  id: string; email: string; passwordHash: string; role: Role;
  profile: { name: string; phone: string; organizationName?: string };
  permissions: Permission[];
};

export class PostgresUserRepository implements UserRepository {
  // Recibe el repositorio TypeORM asociado al esquema de usuarios.
  constructor(@InjectRepository(UserSchema) private readonly rows: Repository<UserRow>) {}

  // Busca una cuenta por correo o informa que no existe.
  async findByEmail(email: string): Promise<User> {
    const row = await this.rows.findOneBy({ email });
    if (!row) throw new DomainException('No existe una cuenta con ese correo.', 'NOT_FOUND');
    return new User(
      row.id,
      row.email,
      row.passwordHash,
      row.role,
      new UserProfile(row.profile.name, row.profile.phone, row.profile.organizationName),
      new Set(row.permissions),
    );
  }

  // Guarda la cuenta con su perfil y permisos serializados en columnas JSON.
  async save(user: User): Promise<void> {
    await this.rows.save({
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      role: user.role,
      profile: user.profile,
      permissions: [...user.permissions],
    });
  }
}
