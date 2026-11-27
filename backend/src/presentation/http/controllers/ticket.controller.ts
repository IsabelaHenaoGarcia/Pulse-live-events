// Controller HTTP; delega la generación y validación del QR al QrTokenService.
// Solo personal autenticado puede validar una entrada en la puerta.
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '../../../domain/enums/role.enum';
import { QrTokenService } from '../../../domain/services/qr-token.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ValidateQrDto } from '../dto/validate-qr.dto';

@ApiTags('tickets')
@Controller('tickets')
export class TicketController {
  // Recibe el servicio que verifica firmas de QR.
  constructor(private readonly qrTokens: QrTokenService) {}

  // Valida el código presentado para el ingreso.
  @Post('validate')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STAFF)
  validate(@Body() body: ValidateQrDto) {
    return { valid: this.qrTokens.validate(body.token, new Date()) };
  }
}
