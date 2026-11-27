// Servicio del Model; combina precio base, política de demanda y descuento elegido.
// Las políticas se reciben por interfaz y el cupón se resuelve por clave.
import { Inject } from '@nestjs/common';
import { DomainException } from '../domain.exception';
import { Seat } from '../entities/seat.entity';
import { DiscountStrategy } from '../patterns/strategy/discount-strategy';
import { PricingStrategy } from '../patterns/strategy/pricing-strategy';
import { DemandSnapshot, Money } from '../types';
import { DOMAIN_TOKENS } from '../tokens';

export class PricingService {
  // Recibe estrategias, descuentos registrados y precios base por categoría.
  constructor(
    @Inject(DOMAIN_TOKENS.pricingStrategy) private readonly pricing: PricingStrategy,
    @Inject(DOMAIN_TOKENS.defaultDiscount) private readonly defaultDiscount: DiscountStrategy,
    @Inject(DOMAIN_TOKENS.couponDiscounts) private readonly couponDiscounts: ReadonlyMap<string, DiscountStrategy>,
    @Inject(DOMAIN_TOKENS.basePrices) private readonly basePrices: ReadonlyMap<string, Money>,
  ) {}

  // Calcula el precio para el tier del asiento y aplica el descuento configurado.
  quote(seat: Seat, demand: DemandSnapshot, coupon: string): Money {
    const basePrice = this.basePrices.get(seat.tier);
    if (basePrice === undefined) throw new DomainException(`No hay precio para ${seat.tier}.`);
    const demandPrice = this.pricing.price(basePrice, demand);
    const discount = this.couponDiscounts.get(coupon) ?? this.defaultDiscount;
    return discount.apply(demandPrice);
  }
}
