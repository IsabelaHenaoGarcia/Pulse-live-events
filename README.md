# PULSE

PULSE es una plataforma cliente-servidor para explorar eventos, elegir asientos, retenerlos temporalmente y completar una compra de prueba. El mapa recibe cambios en vivo para que varias personas vean la disponibilidad compartida.

El proyecto se desarrolla para **IS294 Arquitectura Cliente Servidor** y como pieza de portafolio. Este README explica cómo ejecutarlo y cómo defender sus decisiones de arquitectura con palabras sencillas.

## Qué incluye

- Mapa de asientos por zonas, con estados disponible, retenido y vendido.
- Retenciones temporales en Redis para reducir el riesgo de que dos personas elijan el mismo asiento.
- PostgreSQL y TypeORM para guardar eventos, asientos, órdenes, entradas y usuarios.
- API REST con NestJS y actualizaciones en vivo mediante WebSocket y Socket.IO.
- Interfaz React, Vite y TypeScript.
- Autenticación JWT, roles, contraseñas con bcrypt y validación de entradas.
- Checkout con pasarela simulada por defecto y soporte preparado para Stripe en modo test.
- Patrones Builder, Factory Method, Strategy, State, Observer y Facade.

## Tecnologías

| Área | Tecnologías |
|---|---|
| Cliente | React, Vite, TypeScript, Socket.IO Client |
| Servidor | TypeScript, NestJS, REST, Socket.IO |
| Persistencia | PostgreSQL, TypeORM, Redis |
| Pruebas | Jest |
| Entorno local | Docker Compose |
| Publicación | Frontend en Vercel; API en Render; PostgreSQL en Neon; Redis en Upstash |

## Ejecutar en local

### Requisitos

- Node.js 22 o posterior y npm.
- Docker Desktop con Docker Compose.

### Con Docker Compose

1. Copia `.env.example` como `.env` en la raíz y revisa los valores locales.
2. En una terminal abierta en la raíz del proyecto, ejecuta:

   ```bash
   docker compose up --build
   ```

3. Abre la interfaz en `http://localhost:5173`.
4. Abre la documentación de la API en `http://localhost:3000/api/docs`.

Para detener los servicios, usa `Ctrl+C`. Para volver a arrancarlos en segundo plano, puedes ejecutar `docker compose up -d`; para apagarlos, `docker compose down`.

### Ejecutar cliente y servidor fuera de Docker

Primero levanta PostgreSQL y Redis con Docker Compose. Luego, desde la raíz instala las dependencias de cada aplicación:

```bash
npm --prefix backend install
npm --prefix frontend install
```

En una terminal, inicia el backend:

```bash
npm run dev:backend
```

En otra terminal, inicia el frontend:

```bash
npm run dev:frontend
```

El cliente usa `http://localhost:3000` como API por defecto. Para cambiarlo, configura `VITE_API_URL` en el entorno del frontend.

## Arquitectura MVC

PULSE organiza el backend alrededor de tres responsabilidades. La View es React; el backend separa la presentación HTTP del dominio y de los adaptadores de infraestructura.

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| **View** | `frontend/src/` | Presenta el mapa y las pantallas. Solicita datos por REST y escucha cambios por WebSocket. `api-client.ts` concentra esas comunicaciones. |
| **Controller** | `backend/src/presentation/http/controllers/` | Recibe rutas HTTP, valida DTOs, toma la identidad autenticada y delega a un servicio o Facade. No calcula precios ni accede a repositorios. |
| **Model / dominio** | `backend/src/domain/` | Contiene entidades con comportamiento, reglas, estados, estrategias, servicios y contratos de repositorio. Las entidades no conocen HTTP ni TypeORM. |
| **Adaptadores** | `backend/src/infrastructure/` | Implementan los contratos del dominio usando PostgreSQL/TypeORM, Redis o Stripe. |

### Recorrido de una compra

```mermaid
sequenceDiagram
    actor Persona
    participant View as React View
    participant API as ApiClient REST
    participant Controller as CheckoutController
    participant Facade as CheckoutFacade
    participant Services as Servicios de dominio
    participant Ports as Repositorios y PaymentGateway
    participant DB as PostgreSQL / Redis
    participant WS as SeatMapGateway

    Persona->>View: Elige una silla
    View->>API: POST /seats/:id/hold
    API->>Controller: Solicitud autenticada
    Controller->>Services: SeatService.holdSeat
    Services->>DB: Retiene con Redis y persiste en PostgreSQL
    Services-->>WS: Publica el cambio de asiento
    WS-->>View: seat.changed a los mapas conectados
    Persona->>View: Confirma checkout
    View->>API: POST /checkout con idempotencyKey
    API->>Controller: Solicitud validada y usuario autenticado
    Controller->>Facade: checkout(request)
    Facade->>Services: Cotiza, crea entradas y coordina la orden
    Services->>Ports: Usa interfaces de persistencia y pago
    Ports->>DB: Guarda la compra y confirma la venta
    Facade-->>View: Devuelve la orden confirmada
```

En palabras sencillas: React pide retener el asiento; el controller pasa la solicitud a `SeatService`; el servicio usa Redis y PostgreSQL y publica el cambio; para pagar, el controller delega a `CheckoutFacade`, que coordina precio, entradas, orden y pasarela.

## SOLID en PULSE

- **SRP — responsabilidad única:** los controllers traducen solicitudes HTTP; entidades como `Seat` y `Order` mantienen sus reglas; los repositorios adaptan la persistencia.
- **OCP y LSP — extensión y sustitución:** `SeatState` y `OrderState` representan estados intercambiables; las estrategias de precio y descuento y las fábricas de entradas permiten agregar comportamientos especializados.
- **ISP — interfaces pequeñas:** `SeatRepository` y `SeatHoldStore` separan el guardado del asiento de su retención temporal.
- **DIP — inversión de dependencias:** servicios como `SeatService` dependen de contratos como `SeatRepository` y `SeatHoldStore`; PostgreSQL y Redis implementan esos contratos en `infrastructure/`.

### Alcance y puntos para auditar

Las decisiones SOLID se aplican donde varía el comportamiento del dominio, pero no todo el proyecto está completamente desacoplado:

- `CheckoutFacade` coordina servicios concretos de dominio (`SeatService`, `PricingService` y `OrderService`), además de depender de interfaces para pagos y persistencia.
- Algunos servicios del dominio usan decoradores de inyección de NestJS (`@Inject`). La lógica de negocio está allí, pero el cableado todavía conoce el framework.
- La View contiene comparaciones de tipo y estado para dibujar o habilitar asientos. Las transiciones del dominio, en cambio, usan State.
- Agregar un nuevo tipo de entrada implica revisar también etiquetas, precios y geometría que la interfaz conoce. La fábrica reduce el acoplamiento en creación, pero no elimina todos los cambios necesarios.

Esta lista sirve para la auditoría y defensa oral: explica qué principio se aplica y reconoce con precisión dónde se podría mejorar.

## Patrones GoF

Cada patrón se usa para separar una variación concreta del resto del sistema.

| Patrón | Ubicación principal | Problema que resuelve | Qué sería más difícil sin él |
|---|---|---|---|
| **Builder** | `domain/patterns/builder/` | Construye usuarios por rol con los datos y permisos adecuados. `UserDirector` utiliza builders de asistente, organizador y staff. | La creación de usuarios se llenaría de condiciones por rol y mezclaría configuraciones diferentes. |
| **Factory Method** | `domain/patterns/factory-method/` | Crea entradas generales, VIP o Palco mediante fábricas especializadas. | Checkout tendría que decidir qué clase concreta crear y conocer cómo se construye cada entrada. |
| **Strategy** | `domain/patterns/strategy/` | Permite intercambiar cálculo de precios y descuentos, por ejemplo precio fijo, demanda dinámica, cupón o descuento anticipado. | Las fórmulas terminarían mezcladas en condicionales y sería más riesgoso cambiar una regla de precio. |
| **State** | `domain/states/` | Cada estado define las transiciones permitidas de un asiento y de una orden. | Las reglas de disponible, retenido, vendido, pendiente o pagado se dispersarían en condiciones. |
| **Observer** | `domain/patterns/observer/` y `presentation/websocket/` | `SeatEventPublisher` avisa a observadores como métricas, notificaciones y `SeatMapGateway` cuando cambia un asiento. | El servicio de asientos tendría que conocer y llamar uno por uno a todos sus consumidores. |
| **Facade** | `domain/services/checkout.facade.ts` | `CheckoutFacade` presenta una sola operación para coordinar precio, entradas, pago y orden. | El controller tendría que orquestar todos esos pasos y dejaría de ser delgado. |



## Endpoints y documentación

La documentación interactiva está en `http://localhost:3000/api/docs` cuando la API local está activa.

| Uso | Ruta | Acceso |
|---|---|---|
| Listar eventos | `GET /events` | Público |
| Crear evento | `POST /events` | Organizador autenticado |
| Listar asientos de un evento | `GET /seats?eventId=...` | Público |
| Retener asiento | `POST /seats/:seatId/hold` | Requiere JWT |
| Liberar asiento | `DELETE /seats/:seatId/hold` | Requiere JWT |
| Registrar cuenta | `POST /auth/register` | Público |
| Iniciar sesión | `POST /auth/login` | Público |
| Comprar asientos | `POST /checkout` | Requiere JWT |
| Validar entrada | `POST /tickets/validate` | Requiere rol habilitado |

El cliente recibe las actualizaciones de disponibilidad por Socket.IO en el namespace `/seat-map`, mediante el evento `seat.changed`.

## Pruebas y calidad

Desde la raíz puedes ejecutar:

```bash
npm --prefix backend test
npm --prefix backend run test:integration
npm --prefix backend run lint
npm --prefix frontend run lint
npm --prefix frontend run build
```

La integración de concurrencia en `backend/src/integration/seat-concurrency.integration.spec.ts` simula 50 intentos de retener el mismo asiento y comprueba que solo uno gane. Las pruebas de integración requieren PostgreSQL y Redis disponibles y las variables de prueba correspondientes.

## Despliegue de demostración

- **Frontend:** Vercel, con directorio raíz `frontend` y variable `VITE_API_URL` apuntando a la API pública de Render.
- **Backend:** Render, usando el Dockerfile de `backend/`.
- **Base de datos:** PostgreSQL en Neon; Redis en Upstash.
- **Variables sensibles:** configúralas en los paneles de los proveedores. No subas `.env` ni secretos al repositorio.
- **Pagos:** usa `PAYMENT_MODE=mock` para la demo; no uses claves reales de cobro.

Un arreglo de base vacío puede responder correctamente a `GET /events` con `[]`, pero la interfaz seguirá en modo demostración porque aún no hay eventos. Para una demo conectada se requiere crear el esquema y cargar un evento y asientos en la base remota.

Los servicios gratuitos pueden suspenderse por inactividad o tener límites de uso; por eso la primera petición después de un tiempo puede tardar.

## Estructura del proyecto

```text
backend/src/
  domain/          # Entidades, estados, servicios, patrones y contratos
  infrastructure/  # Adaptadores de PostgreSQL, Redis y pagos
  presentation/    # Controllers HTTP, DTOs, filtros y gateway WebSocket
frontend/src/      # View React, cliente de API y estilos
docs/              # UML, bitácora y documentos del proyecto
```

El diagrama de referencia está en [`docs/pulse-uml.puml`](docs/pulse-uml.puml) y el registro de trabajo en [`docs/bitacora-ia.md`](docs/bitacora-ia.md).
