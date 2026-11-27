// Servicio del Model; firma y valida códigos QR temporales con HMAC-SHA256.
// Cada token dura 30 segundos y se acepta durante la ventana actual y la previa.
import { Inject } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Ticket } from '../entities/ticket.entity';
import { DOMAIN_TOKENS } from '../tokens';

export class QrTokenService {
  // Recibe el secreto privado usado para firmar los códigos QR.
  constructor(@Inject(DOMAIN_TOKENS.qrSecret) private readonly secret: string) {
    if (!secret) throw new Error('QR_SECRET debe estar configurado.');
  }

  // Genera un token firmado que identifica ticket y ventana de treinta segundos.
  generate(ticket: Ticket, at: Date): string {
    const window = Math.floor(at.getTime() / 30_000);
    const message = `${ticket.id}.${window}`;
    return `${message}.${this.sign(message)}`;
  }

  // Acepta una firma válida de la ventana actual o de la inmediatamente anterior.
  validate(token: string, at: Date): boolean {
    const [ticketId, windowText, providedSignature, ...extraParts] = token.split('.');
    if (!ticketId || !windowText || !providedSignature || extraParts.length > 0) return false;
    const window = Number(windowText);
    if (!Number.isInteger(window)) return false;
    const currentWindow = Math.floor(at.getTime() / 30_000);
    const allowedWindows = [currentWindow, currentWindow - 1];
    const matchingSignatures = allowedWindows
      .filter((allowedWindow) => allowedWindow === window)
      .map((allowedWindow) => this.sign(`${ticketId}.${allowedWindow}`));
    return matchingSignatures.some((signature) => {
      const provided = Buffer.from(providedSignature, 'hex');
      const expected = Buffer.from(signature, 'hex');
      return provided.length === expected.length && timingSafeEqual(provided, expected);
    });
  }

  // Produce una firma hexadecimal HMAC-SHA256 para el mensaje indicado.
  private sign(message: string): string {
    return createHmac('sha256', this.secret).update(message).digest('hex');
  }
}
