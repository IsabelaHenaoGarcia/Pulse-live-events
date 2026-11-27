// Punto de entrada de infraestructura; configura NestJS y habilita la API HTTP.
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { DomainExceptionFilter } from './presentation/http/domain-exception.filter';

// Inicia el servidor en el puerto configurado o en el puerto local 3000.
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: true }); // Permite llamadas REST desde el frontend local.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new DomainExceptionFilter());
  const swaggerConfig = new DocumentBuilder().setTitle('PULSE API').setDescription('API de eventos en vivo PULSE').setVersion('1.0').addBearerAuth().build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
}

void bootstrap();
