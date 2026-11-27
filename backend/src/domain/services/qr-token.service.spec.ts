// Pruebas unitarias del servicio QR; verifican vigencia, firma y tolerancia de reloj.
import { Seat } from '../entities/seat.entity';
import { GeneralTicket } from '../entities/general-ticket.entity';
import { TicketType } from '../enums/ticket-type.enum';
import { QrTokenService } from './qr-token.service';

// Crea una entrada general para identificarla dentro del token.
function createTicket(): GeneralTicket {
  const seat = new Seat('seat-1', 'A', 1, 1, TicketType.GENERAL, 'event-1');
  return new GeneralTicket('ticket-1', 'user-1', seat, 100, []);
}

describe('QrTokenService', () => {
  // Acepta el código firmado dentro de su ventana actual.
  it('validates a token in the current 30-second window', () => {
    const service = new QrTokenService('secret-key');
    const now = new Date('2026-11-22T12:00:20Z');
    expect(service.validate(service.generate(createTicket(), now), now)).toBe(true);
  });

  // Acepta la ventana anterior para tolerar una pequeña diferencia de reloj.
  it('accepts the immediately previous window', () => {
    const service = new QrTokenService('secret-key');
    const previousWindow = new Date('2026-11-22T12:00:00Z');
    const currentWindow = new Date('2026-11-22T12:00:30Z');
    expect(service.validate(service.generate(createTicket(), previousWindow), currentWindow)).toBe(true);
  });

  // Rechaza códigos con más de una ventana de antigüedad.
  it('rejects a token older than the previous window', () => {
    const service = new QrTokenService('secret-key');
    const oldTime = new Date('2026-11-22T12:00:00Z');
    const currentTime = new Date('2026-11-22T12:01:00Z');
    expect(service.validate(service.generate(createTicket(), oldTime), currentTime)).toBe(false);
  });

  // Rechaza firmas alteradas y textos mal formados.
  it('rejects tampered and malformed tokens', () => {
    const service = new QrTokenService('secret-key');
    const now = new Date('2026-11-22T12:00:20Z');
    const token = service.generate(createTicket(), now);
    expect(service.validate(`${token.slice(0, -1)}0`, now)).toBe(false);
    expect(service.validate('invalid', now)).toBe(false);
  });
});
