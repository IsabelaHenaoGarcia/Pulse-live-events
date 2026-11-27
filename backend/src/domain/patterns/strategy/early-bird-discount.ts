// Strategy del Model; aplica el descuento de compra anticipada configurado.
// El servicio elige esta clase cuando la compra cumple la ventana promocional.
import { Money } from '../../types';
import { DiscountStrategy } from './discount-strategy';

export class EarlyBirdDiscount implements DiscountStrategy {
  // Guarda la fracción de descuento anticipado.
  private readonly discountRate: number;

  // Configura una tasa entre cero y uno para evitar valores inválidos.
  constructor(discountRate: number) {
    this.discountRate = Math.min(1, Math.max(0, discountRate));
  }

  // Reduce el precio según la tasa de compra anticipada.
  apply(price: Money): Money {
    return price * (1 - this.discountRate);
  }
}
