// Tipos de la View; describen las respuestas REST y los eventos del mapa.
export type SeatStatus = 'AVAILABLE' | 'HELD' | 'SOLD';
export type TicketTier = 'GENERAL' | 'VIP' | 'BOX';

// Evento que la API muestra en el selector de eventos.
export interface PulseEvent {
  id: string;
  name: string;
  date: string;
  venue: string;
}

// Asiento público del mapa, sin datos personales de quien lo retiene.
export interface SeatItem {
  id: string;
  section: string;
  row: number;
  number: number;
  tier: TicketTier;
  status: SeatStatus;
}

// Evento websocket enviado después de persistir un cambio de asiento.
export interface SeatChangedEvent {
  eventId: string;
  seatId: string;
  previousStatus: SeatStatus;
  currentStatus: SeatStatus;
  userId: string | null;
  salesDelta: number;
  changedAt: string;
}

// Datos agregados que devuelve el panel de organización.
export interface SalesMetrics {
  eventId: string;
  totalSales: number;
}
