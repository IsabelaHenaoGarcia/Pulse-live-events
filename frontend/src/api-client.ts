// Cliente de la View; concentra las llamadas HTTP y Socket.IO hacia el backend.
// Los componentes React no conocen URLs, headers ni formatos de transporte.
import { io, Socket } from 'socket.io-client';
import { PulseEvent, SalesMetrics, SeatChangedEvent, SeatItem } from './types';

const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export class ApiClient {
  // Devuelve las opciones de autenticación actuales sin acoplar vistas al storage.
  private static headers(): HeadersInit {
    const token = window.localStorage.getItem('pulse.accessToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // Llama al endpoint REST y convierte respuestas no exitosas en errores legibles.
  private static async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...ApiClient.headers(),
        ...options.headers,
      },
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({})) as { message?: string };
      throw new Error(body.message ?? `La solicitud falló (${response.status}).`);
    }
    const responseBody = await response.text();
    return responseBody ? JSON.parse(responseBody) as T : undefined as T;
  }

  // Devuelve los eventos que ya fueron publicados.
  static listEvents(): Promise<PulseEvent[]> {
    return ApiClient.request('/events');
  }

  // Devuelve el mapa de asientos del evento solicitado.
  static listSeats(eventId: string): Promise<SeatItem[]> {
    return ApiClient.request(`/seats?eventId=${encodeURIComponent(eventId)}`);
  }

  // Retiene el asiento para el usuario autenticado.
  static holdSeat(seatId: string): Promise<void> {
    return ApiClient.request(`/seats/${encodeURIComponent(seatId)}/hold`, { method: 'POST' });
  }

  // Libera una retención cuando la persona abandona el checkout.
  static releaseSeat(seatId: string): Promise<void> {
    return ApiClient.request(`/seats/${encodeURIComponent(seatId)}/hold`, { method: 'DELETE' });
  }

  // Lee el identificador del token para distinguir nuestras retenciones en el mapa.
  static currentUserId(): string | null {
    const token = window.localStorage.getItem('pulse.accessToken');
    if (!token) return null;
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return (JSON.parse(window.atob(payload)) as { sub?: string }).sub ?? null;
    } catch {
      return null;
    }
  }

  // Envía el pago y conserva la misma clave idempotente durante los reintentos.
  static checkout(seatIds: string[], idempotencyKey: string): Promise<{ id: string; total: number }> {
    return ApiClient.request('/checkout', {
      method: 'POST',
      body: JSON.stringify({ seatIds, idempotencyKey, paymentToken: 'tok_visa' }),
    });
  }

  // Devuelve el conteo de ventas autorizadas del evento.
  static metrics(eventId: string): Promise<SalesMetrics> {
    return ApiClient.request(`/events/${encodeURIComponent(eventId)}/metrics`);
  }

  // Inicia sesión y guarda el token que usarán las siguientes operaciones.
  static async login(email: string, password: string): Promise<void> {
    const result = await ApiClient.request<{ accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    window.localStorage.setItem('pulse.accessToken', result.accessToken);
  }

  // Escucha cambios de asiento y devuelve una función que cierra la conexión.
  static subscribeToSeatChanges(onChange: (_event: SeatChangedEvent) => void): () => void {
    const socket: Socket = io(`${apiBase}/seat-map`, { transports: ['websocket', 'polling'] });
    socket.on('seat.changed', onChange);
    return () => socket.disconnect();
  }
}
