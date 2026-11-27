// Strategy del Model; aplica el porcentaje del cupón validado y entregado al constructor.
// La validación del código corresponde al servicio; esta clase solo calcula el descuento.
import { Money } from '../../types';
import { DiscountStrategy } from './discount-strategy';

export class CouponDiscount implements DiscountStrategy {
  // Guarda la fracción de descuento autorizada para el cupón.
  private readonly discountRate: number;

  // Configura una tasa entre cero y uno para evitar descuentos fuera de rango.
  constructor(discountRate: number) {
    this.discountRate = Math.min(1, Math.max(0, discountRate));
  }

  // Reduce el precio según la tasa del cupón.
  apply(price: Money): Money {
    return price * (1 - this.discountRate);
  }
}
