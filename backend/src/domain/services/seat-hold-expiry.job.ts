// Job del Model; revisa periódicamente las retenciones cuyo TTL Redis expiró.
// Publica cambios mediante SeatService para mantener actualizado el mapa en vivo.
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SeatService } from './seat.service';

@Injectable()
export class SeatHoldExpiryJob {
  // Recibe el servicio que libera retenciones vencidas.
  constructor(private readonly seats: SeatService) {}

  // Ejecuta la revisión una vez por minuto en el proceso de backend.
  @Cron(CronExpression.EVERY_MINUTE)
  run(): Promise<void> {
    return this.seats.expireHolds();
  }
}
