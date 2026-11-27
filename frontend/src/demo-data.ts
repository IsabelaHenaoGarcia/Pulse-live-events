// Datos explícitos de demostración; se usan solo cuando la API todavía no tiene eventos.
import { PulseEvent, SeatItem, TicketTier } from './types';

export const demoEvent: PulseEvent = {
  id: 'pulse-demo-event',
  name: 'Ritmo de ciudad',
  date: 'Vista de demostración',
  venue: 'Sala PULSE',
};

// Genera filas visuales estables para que la selección local sea interactiva.
export function createDemoSeats(): SeatItem[] {
  const seats: SeatItem[] = [];
  const layouts: Array<{ tier: TicketTier; section: string; rows: number; columns: number }> = [
    { tier: 'BOX', section: 'PALCO', rows: 1, columns: 6 },
    { tier: 'VIP', section: 'VIP', rows: 2, columns: 8 },
    { tier: 'GENERAL', section: 'PISTA', rows: 4, columns: 10 },
  ];
  layouts.forEach((layout) => {
    for (let row = 1; row <= layout.rows; row += 1) {
      for (let number = 1; number <= layout.columns; number += 1) {
        const sold = seats.length < 42;
        seats.push({
          id: `demo-${layout.section}-${row}-${number}`,
          section: layout.section,
          row,
          number,
          tier: layout.tier,
          status: sold ? 'SOLD' : 'AVAILABLE',
        });
      }
    }
  });
  return seats;
}

export const demoPrices: Record<TicketTier, number> = { GENERAL: 100, VIP: 250, BOX: 500 };

export const demoSalesByMinute = [2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5];
