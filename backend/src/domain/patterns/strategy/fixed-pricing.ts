// Strategy del Model; mantiene el precio base cuando no se desea ajuste por demanda.
// Se puede reemplazar por otra política sin ramificar el servicio consumidor.
import { DemandSnapshot, Money } from '../../types';
import { PricingStrategy } from './pricing-strategy';

export class FixedPricing implements PricingStrategy {
  // Devuelve el precio base sin considerar el nivel de ocupación.
  price(base: Money, _demand: DemandSnapshot): Money {
    return base;
  }
}
