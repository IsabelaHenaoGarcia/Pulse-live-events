// Esquemas TypeORM del adaptador PostgreSQL; mantienen los detalles fuera del dominio.
import { EntitySchema } from 'typeorm';

// Define las columnas persistidas para los eventos.
export const EventSchema = new EntitySchema({
  name: 'PulseEvent',
  tableName: 'events',
  columns: {
    id: { type: String, primary: true },
    name: { type: String },
    date: { type: 'timestamptz' },
    venue: { type: String },
  },
});

// Define asientos, estado actual, versión de concurrencia y unicidad de ubicación.
export const SeatSchema = new EntitySchema({
  name: 'PulseSeat',
  tableName: 'seats',
  columns: {
    id: { type: String, primary: true },
    eventId: { type: String },
    section: { type: String },
    row: { type: Number },
    number: { type: Number },
    tier: { type: 'enum', enum: ['GENERAL', 'VIP', 'BOX'] },
    status: { type: 'enum', enum: ['AVAILABLE', 'HELD', 'SOLD'], default: 'AVAILABLE' },
    holderId: { type: String, nullable: true },
    version: { type: Number, version: true, default: 1 },
  },
  uniques: [{ columns: ['eventId', 'section', 'row', 'number'] }],
});

// Define entradas y asegura que un asiento pertenezca a una sola entrada.
export const TicketSchema = new EntitySchema({
  name: 'PulseTicket',
  tableName: 'tickets',
  columns: {
    id: { type: String, primary: true },
    ownerId: { type: String },
    seatId: { type: String, unique: true },
    orderId: { type: String },
    ticketType: { type: 'enum', enum: ['GENERAL', 'VIP', 'BOX'] },
    basePrice: { type: 'numeric', precision: 12, scale: 2 },
    benefits: { type: 'jsonb' },
  },
});

// Define órdenes con versión optimista para detectar escrituras concurrentes.
export const OrderSchema = new EntitySchema({
  name: 'PulseOrder',
  tableName: 'orders',
  columns: {
    id: { type: String, primary: true },
    userId: { type: String },
    total: { type: 'numeric', precision: 12, scale: 2 },
    status: { type: 'enum', enum: ['PENDING', 'PAID', 'CANCELLED', 'REFUNDED'], default: 'PENDING' },
    version: { type: Number, version: true, default: 1 },
  },
});

// Define usuarios y restricciones únicas para correo electrónico.
export const UserSchema = new EntitySchema({
  name: 'PulseUser',
  tableName: 'users',
  columns: {
    id: { type: String, primary: true },
    email: { type: String, unique: true },
    passwordHash: { type: String },
    role: { type: 'enum', enum: ['ATTENDEE', 'ORGANIZER', 'STAFF'] },
    profile: { type: 'jsonb' },
    permissions: { type: 'jsonb' },
  },
});
