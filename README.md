# PULSE

Plataforma cliente-servidor para eventos en vivo. Este repositorio comienza con la estructura de la Fase 0 de IS294; las funciones de dominio se incorporarán por fases.

## Requisitos

- Node.js 22 o posterior y npm.
- Docker Desktop con Docker Compose.

## Inicio de infraestructura

1. Copia `.env.example` a `.env` y ajusta sus valores para tu entorno.
2. Ejecuta `docker compose up --build` desde la raíz.
3. La interfaz estará en `http://localhost:5173`; la API NestJS estará en `http://localhost:3000`.

También puedes iniciar PostgreSQL y Redis con Docker Compose, y ejecutar `npm install` dentro de `backend` y `frontend`; luego usa `npm run dev:backend` o `npm run dev:frontend` desde la raíz.

La documentación interactiva de la API está en `http://localhost:3000/api/docs`. Los pagos usan `PAYMENT_MODE=mock` por defecto; para pruebas con Stripe configura `PAYMENT_MODE=stripe_test` y una clave `sk_test_...` en `.env`.

## Estructura inicial

- `backend/`: API NestJS y configuración de TypeORM y Redis.
- `frontend/`: cliente React con Vite.
- `docs/bitacora-ia.md`: registro de implementación y auditoría estudiantil.

El UML de referencia debe estar en `docs/pulse-uml.puml` para guiar las fases de dominio.
