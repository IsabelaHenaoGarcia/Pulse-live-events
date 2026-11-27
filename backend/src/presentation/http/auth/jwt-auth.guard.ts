// Adaptador Controller; valida la firma HS256 del token antes de entrar a una ruta protegida.
// El guard transforma el payload validado en el usuario disponible para el controller.
import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { DOMAIN_TOKENS } from '../../../domain/tokens';

type AuthenticatedRequest = { headers: { authorization?: string }; user?: Record<string, unknown> };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  // Recibe la misma clave con la que UserService firma tokens.
  constructor(@Inject(DOMAIN_TOKENS.jwtSecret) private readonly secret: string) {}

  // Valida bearer token, firma y vencimiento sin consultar repositorios.
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedException('Falta el token Bearer.');
    const token = authorization.slice('Bearer '.length);
    const [header, payload, signature, ...extra] = token.split('.');
    if (!header || !payload || !signature || extra.length > 0) throw new UnauthorizedException('Token inválido.');
    let decodedHeader: { alg?: string };
    let claims: Record<string, unknown>;
    try {
      decodedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8')) as { alg?: string };
      claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown>;
    } catch {
      throw new UnauthorizedException('Contenido del token inválido.');
    }
    if (decodedHeader.alg !== 'HS256') throw new UnauthorizedException('Algoritmo de token inválido.');
    const expected = createHmac('sha256', this.secret).update(`${header}.${payload}`).digest();
    const received = Buffer.from(signature, 'base64url');
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      throw new UnauthorizedException('Firma del token inválida.');
    }
    if (typeof claims.exp !== 'number' || claims.exp <= Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('El token expiró.');
    }
    request.user = claims;
    return true;
  }
}
