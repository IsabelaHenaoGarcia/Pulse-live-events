// Controller HTTP; delega la publicación, listado y métricas al EventService.
// Los permisos de publicación y consulta se declaran como metadatos de ruta.
import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import { Event } from '../../../domain/entities/event.entity';
import { Role } from '../../../domain/enums/role.enum';
import { EventService } from '../../../domain/services/event.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { EventDto } from '../dto/event.dto';

@ApiTags('events')
@Controller('events')
export class EventController {
  // Recibe el servicio de eventos por inyección de NestJS.
  constructor(private readonly events: EventService) {}

  // Devuelve eventos publicados.
  @Get()
  list() {
    return this.events.list();
  }

  // Publica el evento validado para una cuenta organizadora.
  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ORGANIZER)
  async publish(@Body() body: EventDto) {
    const event = new Event(randomUUID(), body.name, new Date(body.date), body.venue);
    await this.events.publish(event);
    return event;
  }

  // Devuelve métricas del evento solicitado.
  @Get(':eventId/metrics')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ORGANIZER)
  metrics(@Param('eventId') eventId: string) {
    return this.events.metrics(eventId);
  }
}
