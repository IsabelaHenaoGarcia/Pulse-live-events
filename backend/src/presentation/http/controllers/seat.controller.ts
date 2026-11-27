// Controller HTTP; delega retenciones y liberaciones a SeatService.
// El usuario de la retención se toma del token validado, no del cuerpo enviado.
import { Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SeatService } from '../../../domain/services/seat.service';
import { ListSeatsQuery } from '../dto/list-seats.query';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

type AuthenticatedRequest = { user: { sub: string } };

@ApiTags('seats')
@Controller('seats')
export class SeatController {
  // Recibe el servicio de asientos por inyección de NestJS.
  constructor(private readonly seats: SeatService) {}

  // Devuelve los asientos de un evento para dibujar su mapa en el cliente.
  @Get()
  @ApiOperation({ summary: 'Lista el mapa público de un evento' })
  list(@Query() query: ListSeatsQuery) {
    return this.seats.listSeats(query.eventId);
  }

  // Retiene el asiento indicado para la identidad del token.
  @Post(':seatId/hold')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  hold(@Param('seatId') seatId: string, @Req() request: AuthenticatedRequest) {
    return this.seats.holdSeat(seatId, request.user.sub);
  }

  // Libera la retención del asiento indicado.
  @Delete(':seatId/hold')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  release(@Param('seatId') seatId: string, @Req() request: AuthenticatedRequest) {
    return this.seats.releaseSeat(seatId, request.user.sub);
  }
}
