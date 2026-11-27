// Strategy del Model; define una política intercambiable para aplicar descuentos.
// PricingService puede combinar cualquier descuento sin conocer su fórmula.
import { Money } from '../../types';

export interface DiscountStrategy {
  // Devuelve el precio resultante de aplicar una política de descuento.
  apply(price: Money): Money;
}
