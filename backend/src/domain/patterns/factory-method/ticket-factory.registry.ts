// Registry del Model; localiza una fábrica registrada sin condicionales por tipo.
// El mapa permite ampliar tipos de entrada agregando una fábrica y su registro.
import { DomainException } from '../../domain.exception';
import { TicketType } from '../../enums/ticket-type.enum';
import { TicketFactory } from './ticket.factory';

export class TicketFactoryRegistry {
  // Indexa fábricas por categoría para resolverlas directamente.
  private readonly factories: ReadonlyMap<TicketType, TicketFactory>;

  // Recibe las fábricas disponibles como colección ya construida por configuración.
  constructor(factories: ReadonlyMap<TicketType, TicketFactory>) {
    this.factories = factories;
  }

  // Devuelve la fábrica del nivel o lanza un error de dominio si no está registrada.
  forTier(tier: TicketType): TicketFactory {
    const factory = this.factories.get(tier);
    if (!factory) {
      throw new DomainException(`No existe fábrica registrada para ${tier}.`);
    }
    return factory;
  }
}
