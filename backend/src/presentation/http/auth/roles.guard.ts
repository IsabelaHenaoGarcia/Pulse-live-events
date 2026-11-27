// Adaptador Controller; compara el rol autenticado con los roles permitidos por ruta.
// No realiza consultas ni lógica de negocio.
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../../../domain/enums/role.enum';
import { ROLES_KEY } from './roles.decorator';

type AuthenticatedRequest = { user?: { role?: string } };

@Injectable()
export class RolesGuard implements CanActivate {
  // Recibe el lector de metadatos configurados en las rutas.
  constructor(private readonly reflector: Reflector) {}

  // Permite la ruta si no requiere roles o si el token tiene uno permitido.
  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!roles || roles.length === 0) return true;
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return roles.includes(request.user?.role as Role);
  }
}
