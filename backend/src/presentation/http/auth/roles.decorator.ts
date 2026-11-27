// Metadato Controller; declara qué roles pueden acceder a una ruta.
import { SetMetadata } from '@nestjs/common';
import { Role } from '../../../domain/enums/role.enum';

export const ROLES_KEY = 'pulse_allowed_roles';

// Adjunta roles permitidos para que RolesGuard los verifique.
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
