// Pruebas unitarias de la pasarela mock; comprueban cargos simulados e idempotencia.
import { DomainException } from '../../domain.exception';
import { MockPaymentGateway } from './mock-payment.gateway';

describe('MockPaymentGateway', () => {
  // Devuelve el mismo resultado al repetir el cargo con su clave original.
  it('returns the original charge for a repeated idempotency key', async () => {
    const gateway = new MockPaymentGateway();
    const first = await gateway.charge(125, 'tok_visa', 'purchase-123');
    const retry = await gateway.charge(125, 'tok_visa', 'purchase-123');
    expect(retry).toEqual(first);
    expect(retry.status).toBe('SUCCEEDED');
  });

  // Evita que una misma clave idempotente se reutilice con otro monto.
  it('rejects reuse of a key for a different amount', async () => {
    const gateway = new MockPaymentGateway();
    await gateway.charge(125, 'tok_visa', 'purchase-123');
    await expect(gateway.charge(150, 'tok_visa', 'purchase-123')).rejects.toThrow(DomainException);
  });

  // Devuelve un resultado fallido para un token de prueba no válido.
  it('returns a failed result for an invalid mock token', async () => {
    const gateway = new MockPaymentGateway();
    await expect(gateway.charge(125, 'invalid', 'purchase-124')).resolves.toMatchObject({ status: 'FAILED' });
  });
});
