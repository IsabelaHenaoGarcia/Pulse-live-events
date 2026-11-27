// Pruebas unitarias de Factory Method; verifican producto, configuración y búsqueda por tier.
import { BoxTicket } from '../../entities/box-ticket.entity';
import { GeneralTicket } from '../../entities/general-ticket.entity';
import { Seat } from '../../entities/seat.entity';
import { VipTicket } from '../../entities/vip-ticket.entity';
import { DomainException } from '../../domain.exception';
import { TicketType } from '../../enums/ticket-type.enum';
import { BoxTicketFactory } from './box-ticket.factory';
import { GeneralTicketFactory } from './general-ticket.factory';
import { TicketFactoryRegistry } from './ticket-factory.registry';
import { VipTicketFactory } from './vip-ticket.factory';

// Crea un asiento de muestra que las fábricas asociarán a cada entrada.
function createSeat(tier: TicketType): Seat {
  return new Seat(`seat-${tier}`, 'A', 1, 1, tier);
}

// Registra las tres fábricas con precios de ejemplo controlados por la prueba.
function createRegistry(): TicketFactoryRegistry {
  return new TicketFactoryRegistry(new Map([
    [TicketType.GENERAL, new GeneralTicketFactory(100, ['Acceso general'])],
    [TicketType.VIP, new VipTicketFactory(250, ['Acceso prioritario'])],
    [TicketType.BOX, new BoxTicketFactory(500, ['Palco privado'])],
  ]));
}

describe('TicketFactoryRegistry', () => {
  // Comprueba que la fábrica general crea el subtipo correcto con su configuración.
  it('creates a configured general ticket', () => {
    const ticket = createRegistry().forTier(TicketType.GENERAL).createTicket(createSeat(TicketType.GENERAL), 'user-1');
    expect(ticket).toBeInstanceOf(GeneralTicket);
    expect(ticket.ownerId).toBe('user-1');
    expect(ticket.basePrice()).toBe(100);
    expect(ticket.benefits()).toEqual(['Acceso general']);
  });

  // Comprueba que la fábrica VIP crea el subtipo correspondiente.
  it('creates a configured VIP ticket', () => {
    const ticket = createRegistry().forTier(TicketType.VIP).createTicket(createSeat(TicketType.VIP), 'user-2');
    expect(ticket).toBeInstanceOf(VipTicket);
    expect(ticket.seat.id).toBe('seat-VIP');
    expect(ticket.basePrice()).toBe(250);
  });

  // Comprueba que la fábrica de palco crea el subtipo correspondiente.
  it('creates a configured box ticket', () => {
    const ticket = createRegistry().forTier(TicketType.BOX).createTicket(createSeat(TicketType.BOX), 'user-3');
    expect(ticket).toBeInstanceOf(BoxTicket);
    expect(ticket.basePrice()).toBe(500);
  });

  // Comprueba que el registro informa si falta una fábrica para la categoría.
  it('rejects a ticket tier without a registered factory', () => {
    const registry = new TicketFactoryRegistry(new Map());
    expect(() => registry.forTier(TicketType.GENERAL)).toThrow(DomainException);
  });

  // Comprueba que modificar una lista devuelta no altera beneficios internos.
  it('returns a copy of the ticket benefits', () => {
    const ticket = createRegistry().forTier(TicketType.GENERAL).createTicket(createSeat(TicketType.GENERAL), 'user-1');
    ticket.benefits().push('cambio externo');
    expect(ticket.benefits()).toEqual(['Acceso general']);
  });
});
