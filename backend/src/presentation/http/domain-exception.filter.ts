// Adaptador HTTP; convierte errores propios del dominio en códigos y respuestas REST.
// El dominio conserva independencia de NestJS y de los estados HTTP.
import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { DomainException } from '../../domain/domain.exception';

type HttpResponse = { status(code: number): HttpResponse; json(body: unknown): void };

@Catch(DomainException)
export class DomainExceptionFilter implements ExceptionFilter {
  // Traduce conflictos a 409 y errores de regla a 422 con un mensaje claro.
  catch(exception: DomainException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<HttpResponse>();
    const status = exception.code === 'SEAT_CONFLICT' || exception.code === 'CONCURRENT_MODIFICATION'
      || exception.code === 'IDEMPOTENCY_CONFLICT'
      ? HttpStatus.CONFLICT
      : exception.code === 'NOT_FOUND'
        ? HttpStatus.NOT_FOUND
        : exception.code.startsWith('AUTHENTICATION')
          ? HttpStatus.UNAUTHORIZED
          : HttpStatus.UNPROCESSABLE_ENTITY;
    response.status(status).json({ statusCode: status, code: exception.code, message: exception.message });
  }
}
