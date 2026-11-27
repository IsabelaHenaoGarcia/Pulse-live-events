// Controller HTTP; traduce el DTO y el usuario autenticado a una llamada a CheckoutFacade.
// El controller no calcula precio, no carga repositorios ni coordina pagos.
import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CheckoutFacade } from '../../../domain/services/checkout.facade';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CheckoutDto } from '../dto/checkout.dto';

type AuthenticatedRequest = { user: { sub: string } };

@ApiTags('checkout')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('checkout')
export class CheckoutController {
  // Recibe la fachada que coordina el proceso de compra.
  constructor(private readonly checkoutFacade: CheckoutFacade) {}

  // Envía la compra validada con el usuario autenticado.
  @Post()
  checkout(@Body() body: CheckoutDto, @Req() request: AuthenticatedRequest) {
    return this.checkoutFacade.checkout({ ...body, userId: request.user.sub });
  }
}
