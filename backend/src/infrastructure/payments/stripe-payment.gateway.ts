// Adaptador Stripe del Model; procesa pagos en modo test mediante el puerto PaymentGateway.
// La clave secreta llega por inyección de configuración y la clave idempotente evita duplicados.
import { Inject } from '@nestjs/common';
import Stripe from 'stripe';
import { DomainException } from '../../domain/domain.exception';
import { PaymentGateway } from '../../domain/patterns/payment/payment-gateway';
import { DOMAIN_TOKENS } from '../../domain/tokens';
import { Money, PaymentResult } from '../../domain/types';

export class StripePaymentGateway implements PaymentGateway {
  // Recibe una instancia Stripe inicializada con una clave secreta de test.
  constructor(@Inject(DOMAIN_TOKENS.stripeClient) private readonly stripe: Stripe) {}

  // Crea y confirma un PaymentIntent idempotente en la cuenta de prueba.
  async charge(amount: Money, token: string, idempotencyKey: string): Promise<PaymentResult> {
    try {
      const intent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100),
        currency: 'usd',
        payment_method: token,
        confirm: true,
      }, { idempotencyKey });
      return { paymentId: intent.id, status: intent.status === 'succeeded' ? 'SUCCEEDED' : 'FAILED' };
    } catch {
      throw new DomainException('Stripe no pudo completar el pago.', 'PAYMENT_FAILED');
    }
  }

  // Solicita a Stripe devolver el pago indicado.
  async refund(paymentId: string): Promise<void> {
    try {
      await this.stripe.refunds.create({ payment_intent: paymentId });
    } catch {
      throw new DomainException('Stripe no pudo completar el reembolso.', 'REFUND_FAILED');
    }
  }
}
