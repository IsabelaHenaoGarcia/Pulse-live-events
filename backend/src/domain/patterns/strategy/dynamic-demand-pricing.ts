// Strategy del Model; incrementa el precio con la ocupación y respeta un tope configurable.
// Sensibilidad y tope se inyectan para ajustar la política sin cambiar su algoritmo.
import { DemandSnapshot, Money } from '../../types';
import { PricingStrategy } from './pricing-strategy';

export class DynamicDemandPricing implements PricingStrategy {
  // Guarda el multiplicador máximo permitido para el precio dinámico.
  private readonly maximumMultiplier: number;
  // Guarda cuánto puede subir el precio al llegar a ocupación completa.
  private readonly fullDemandIncrease: number;

  // Configura el tope y el aumento máximo para este evento.
  constructor(maximumMultiplier: number, fullDemandIncrease: number) {
    this.maximumMultiplier = Math.max(1, maximumMultiplier);
    this.fullDemandIncrease = Math.max(0, fullDemandIncrease);
  }

  // Ajusta el precio según ocupación porcentual y limita el resultado al tope.
  price(base: Money, demand: DemandSnapshot): Money {
    const occupancy = Math.min(100, Math.max(0, demand.occupancyPercentage)) / 100;
    const demandMultiplier = 1 + occupancy * this.fullDemandIncrease;
    const finalMultiplier = Math.min(this.maximumMultiplier, demandMultiplier);
    return base * finalMultiplier;
  }
}
