// Pasarela simulada del Model; permite probar checkout sin procesar cargos reales.
// Recuerda resultados por clave para que repetir una solicitud no duplique el cargo.
import { DomainException } from '../../domain.exception';
import { PaymentGateway } from './payment-gateway';
import { Money, PaymentResult } from '../../types';

export class MockPaymentGateway implements PaymentGateway {
  // Guarda resultados ya procesados para respetar la idempotencia.
  private readonly results = new Map<string, PaymentResult>();
  // Conserva cada monto asociado para detectar reutilización de clave con otra compra.
  private readonly amounts = new Map<string, Money>();

  // Devuelve el mismo pago cuando se repite la clave y valida el token simulado.
  async charge(amount: Money, token: string, idempotencyKey: string): Promise<PaymentResult> {
    const existing = this.results.get(idempotencyKey);
    if (existing) {
      if (this.amounts.get(idempotencyKey) !== amount) {
        throw new DomainException('La clave idempotente ya se usó con otro monto.', 'IDEMPOTENCY_CONFLICT');
      }
      return existing;
    }
    const result: PaymentResult = {
      paymentId: `mock_${idempotencyKey}`,
      status: token.startsWith('tok_') && amount > 0 ? 'SUCCEEDED' : 'FAILED',
    };
    this.results.set(idempotencyKey, result);
    this.amounts.set(idempotencyKey, amount);
    return result;
  }

  // Acepta reembolsos simulados sin comunicarse con servicios externos.
  async refund(_paymentId: string): Promise<void> {}
}
