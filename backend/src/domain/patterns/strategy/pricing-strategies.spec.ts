// Pruebas unitarias de Strategy; verifican precios, descuentos y límites configurados.
import { CouponDiscount } from './coupon-discount';
import { DynamicDemandPricing } from './dynamic-demand-pricing';
import { EarlyBirdDiscount } from './early-bird-discount';
import { FixedPricing } from './fixed-pricing';
import { NoDiscount } from './no-discount';

describe('Pricing strategies', () => {
  // Comprueba que el precio fijo ignora la ocupación.
  it('keeps the base price with fixed pricing', () => {
    expect(new FixedPricing().price(100, { occupancyPercentage: 90 })).toBe(100);
  });

  // Comprueba que el precio dinámico crece de forma proporcional a la ocupación.
  it('raises the price as demand increases', () => {
    const strategy = new DynamicDemandPricing(2, 1);
    expect(strategy.price(100, { occupancyPercentage: 0 })).toBe(100);
    expect(strategy.price(100, { occupancyPercentage: 50 })).toBe(150);
  });

  // Comprueba el tope máximo y limita porcentajes fuera del rango válido.
  it('caps the dynamic price at the configured maximum', () => {
    const strategy = new DynamicDemandPricing(1.4, 2);
    expect(strategy.price(100, { occupancyPercentage: 100 })).toBe(140);
    expect(strategy.price(100, { occupancyPercentage: 150 })).toBe(140);
    expect(strategy.price(100, { occupancyPercentage: -20 })).toBe(100);
  });

  // Comprueba que una estrategia sin descuento conserva el precio.
  it('keeps the price when there is no discount', () => {
    expect(new NoDiscount().apply(100)).toBe(100);
  });

  // Comprueba que el cupón reduce el precio según su tasa configurada.
  it('applies the coupon discount rate', () => {
    expect(new CouponDiscount(0.2).apply(100)).toBe(80);
  });

  // Comprueba que la promoción anticipada aplica su propia tasa.
  it('applies the early bird discount rate', () => {
    expect(new EarlyBirdDiscount(0.15).apply(100)).toBe(85);
  });

  // Comprueba que tasas fuera de rango se limitan entre cero y uno.
  it('clamps discount rates to a safe range', () => {
    expect(new CouponDiscount(-1).apply(100)).toBe(100);
    expect(new EarlyBirdDiscount(2).apply(100)).toBe(0);
  });
});
