// Prueba de integración HTTP; verifica validación y respuestas de los endpoints de autenticación.
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request = require('supertest');
import { UserService } from '../domain/services/user.service';
import { AuthController } from '../presentation/http/controllers/auth.controller';

describe('Auth endpoints integration', () => {
  // Guarda la aplicación HTTP real que ejecuta el controller y sus pipes.
  let app: INestApplication;
  const userService = {
    register: jest.fn().mockResolvedValue({
      id: 'user-1', email: 'ana@example.com', passwordHash: 'hidden-hash', role: 'ATTENDEE',
      profile: { name: 'Ana', phone: '123456' }, permissions: new Set(['BUY_TICKET']),
    }),
    authenticate: jest.fn().mockResolvedValue('signed-token'),
  };

  // Inicializa Nest con el controller y un servicio aislado de almacenamiento externo.
  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [AuthController], providers: [
      { provide: UserService, useValue: userService },
    ] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
  });

  // Detiene el servidor de prueba después de todos los casos.
  afterAll(async () => app.close());

  // Registra una cuenta y confirma que el hash nunca se entrega en la respuesta.
  it('registers a user without exposing the password hash', async () => {
    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'ana@example.com', password: 'a-long-password', role: 'ATTENDEE', name: 'Ana', phone: '123456',
    }).expect(201).expect(({ body }) => {
      expect(body.email).toBe('ana@example.com');
      expect(body.passwordHash).toBeUndefined();
    });
    expect(userService.register).toHaveBeenCalledTimes(1);
  });

  // Rechaza un correo mal formado y campos desconocidos antes de llegar al servicio.
  it('rejects invalid registration input', async () => {
    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'bad-email', password: 'short', role: 'ROOT', name: '', phone: '1', extra: true,
    }).expect(400);
    expect(userService.register).toHaveBeenCalledTimes(1);
  });

  // Devuelve el token generado por el servicio para las credenciales validadas.
  it('returns an access token after login', async () => {
    await request(app.getHttpServer()).post('/auth/login').send({
      email: 'ana@example.com', password: 'a-long-password',
    }).expect(201).expect(({ body }) => expect(body.accessToken).toBe('signed-token'));
  });
});
