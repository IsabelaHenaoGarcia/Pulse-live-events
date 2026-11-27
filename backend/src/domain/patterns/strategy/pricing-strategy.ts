// Strategy del Model; permite cambiar el cálculo del precio sin cambiar PricingService.
// Cada implementación calcula el mismo resultado con una política distinta.
import { DemandSnapshot, Money } from '../../types';

export interface PricingStrategy {
  // Calcula el precio desde el valor base y la demanda observada.
  price(base: Money, demand: DemandSnapshot): Money;
}
