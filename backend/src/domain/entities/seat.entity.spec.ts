// Pruebas unitarias del Model; comprueban todas las transiciones del estado de asiento.
import { DomainException } from '../domain.exception';
import { TicketType } from '../enums/ticket-type.enum';
import { Seat } from './seat.entity';

// Crea un asiento limpio para que cada caso pruebe una transición aislada.
function createSeat(): Seat {
  return new Seat('seat-1', 'A', 1, 1, TicketType.GENERAL);
}

describe('Seat state transitions', () => {
  // Verifica cada método cuando el asiento está disponible.
  it.each([
    { method: 'hold', allowed: true, run: (seat: Seat) => seat.hold('user-1') },
    { method: 'release', allowed: false, run: (seat: Seat) => seat.release() },
    { method: 'sell', allowed: false, run: (seat: Seat) => seat.sell('user-1') },
  ])('handles $method while available', ({ allowed, run }) => {
    const seat = createSeat();
    if (allowed) expect(() => run(seat)).not.toThrow();
    else expect(() => run(seat)).toThrow(DomainException);
  });

  // Verifica cada método cuando el asiento está retenido.
  it.each([
    { method: 'hold', allowed: false, run: (seat: Seat) => seat.hold('user-2') },
    { method: 'release', allowed: true, run: (seat: Seat) => seat.release() },
    { method: 'sell', allowed: true, run: (seat: Seat) => seat.sell('user-1') },
  ])('handles $method while held', ({ allowed, run }) => {
    const seat = createSeat();
    seat.hold('user-1');
    if (allowed) expect(() => run(seat)).not.toThrow();
    else expect(() => run(seat)).toThrow(DomainException);
  });

  // Verifica cada método cuando el asiento ya está vendido.
  it.each([
    { method: 'hold', run: (seat: Seat) => seat.hold('user-2') },
    { method: 'release', run: (seat: Seat) => seat.release() },
    { method: 'sell', run: (seat: Seat) => seat.sell('user-1') },
  ])('rejects $method while sold', ({ run }) => {
    const seat = createSeat();
    seat.hold('user-1');
    seat.sell('user-1');
    expect(() => run(seat)).toThrow(DomainException);
  });

  // Impide que otra cuenta compre un asiento retenido por alguien más.
  it('rejects sale by a user who does not hold the seat', () => {
    const seat = createSeat();
    seat.hold('user-1');
    expect(() => seat.sell('user-2')).toThrow(DomainException);
    expect(seat.getHolderId()).toBe('user-1');
  });
});
