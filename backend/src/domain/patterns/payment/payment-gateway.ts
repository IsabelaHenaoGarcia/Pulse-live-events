// Puerto del Model; define pagos reembolsables sin acoplar el checkout a un proveedor.
// Mock y Stripe implementan este contrato con el mismo resultado.
import { Money, PaymentResult } from '../../types';

export interface PaymentGateway {
  // Cobra el monto con una clave idempotente y devuelve el resultado del proveedor.
  charge(amount: Money, token: string, idempotencyKey: string): Promise<PaymentResult>;
  // Reembolsa un pago identificado por la pasarela.
  refund(paymentId: string): Promise<void>;
}
