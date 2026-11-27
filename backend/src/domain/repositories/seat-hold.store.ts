// Puerto del Model; ofrece retenciones temporales sin depender de Redis.
export interface SeatHoldStore {
  // Retiene el asiento solo si no existe otra retención y aplica el tiempo de vida.
  tryHold(seatId: string, userId: string, ttlMilliseconds: number): Promise<boolean>;
  // Elimina la retención temporal del asiento.
  release(seatId: string, expectedUserId?: string): Promise<void>;
  // Devuelve el usuario titular o null cuando no existe retención activa.
  holderOf(seatId: string): Promise<string | null>;
}
