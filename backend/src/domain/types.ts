// Tipos básicos del dominio; evitan clases auxiliares fuera del UML de esta fase.
export type Money = number;
export type DateTime = Date;

// Datos de registro que el Director distribuye entre los pasos del Builder.
export interface RegistrationData {
  email: string;
  passwordHash: string;
  name: string;
  phone: string;
  organizationName?: string;
}

// Datos recibidos al registrar una cuenta antes de generar su hash de contraseña.
export interface RegistrationRequest {
  email: string;
  password: string;
  name: string;
  phone: string;
  organizationName?: string;
}

// Token firmado que representa una sesión autenticada.
export type Token = string;

// Información básica del evento que se puede devolver a la vista.
export interface EventSummary {
  id: string;
  name: string;
  date: string;
  venue: string;
}

// Resultado común de un cargo solicitado a la pasarela.
export interface PaymentResult {
  paymentId: string;
  status: 'SUCCEEDED' | 'FAILED';
}

// Datos mínimos necesarios para iniciar una compra.
export interface CheckoutRequest {
  userId: string;
  seatIds: string[];
  paymentToken: string;
  idempotencyKey: string;
  coupon?: string;
}

// Datos de ocupación que recibe una estrategia al calcular un precio.
export interface DemandSnapshot {
  occupancyPercentage: number;
}

// Estado legible del asiento que se comparte con los observadores.
export type SeatStatus = 'AVAILABLE' | 'HELD' | 'SOLD';

// Información inmutable que anuncia un cambio en el mapa de asientos.
export interface SeatChangedEvent {
  eventId: string;
  seatId: string;
  previousStatus: SeatStatus;
  currentStatus: SeatStatus;
  userId: string | null;
  salesDelta: number;
  changedAt: DateTime;
}

// Representación pública de un asiento; no expone el identificador de quien lo retiene.
export interface SeatMapItem {
  id: string;
  section: string;
  row: number;
  number: number;
  tier: string;
  status: SeatStatus;
}

// Resumen de ventas que el servicio entrega a la organización.
export interface SalesMetrics {
  eventId: string;
  totalSales: number;
}
