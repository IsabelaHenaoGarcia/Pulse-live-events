// Strategy del Model; representa una compra que no recibe descuento.
// Evita que el servicio tenga que comprobar si hay una promoción activa.
import { Money } from '../../types';
import { DiscountStrategy } from './discount-strategy';

export class NoDiscount implements DiscountStrategy {
  // Devuelve el precio sin modificarlo.
  apply(price: Money): Money {
    return price;
  }
}
