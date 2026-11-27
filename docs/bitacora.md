# Bitácora

## Fase 0: Esqueleto
- Prompt/instrucción recibida: Construir solo la Fase 0 del proyecto PULSE según el prompt del proyecto.
- Qué generó Codex: Estructura inicial de backend NestJS y frontend React con Vite.
  Configuración inicial para PostgreSQL con TypeORM y Redis.
  Docker Compose para levantar los cuatro servicios del stack.
  Variables de entorno de ejemplo, README inicial y archivos de configuración.
- Decisiones de diseño que tomó Codex: Se separaron backend y frontend en proyectos npm independientes. Se preparó inyección de un cliente Redis y configuración TypeORM desde variables de entorno. La sincronización automática de esquema queda limitada a desarrollo.
- Riesgos o dudas que detectas tú mismo en tu código: La conexión Redis está registrada como proveedor raíz y todavía no tiene ciclo de cierre; debe revisarse al crear módulos de dominio. `synchronize` simplifica el arranque local, pero producción requerirá migraciones. El ESLint inicial es deliberadamente pequeño y aún no aplica reglas de TypeScript completas.
- [AUDITORÍA DE LA ESTUDIANTE] Errores o malas prácticas encontradas:
- [AUDITORÍA DE LA ESTUDIANTE] Corrección manual aplicada:
- [AUDITORÍA DE LA ESTUDIANTE] Justificación técnica:

## Fase 1: Dominio y State
- Prompt/instrucción recibida: Continuar con la Fase 1 después de colocar el UML en `docs/pulse-uml.puml`.
- Qué generó Codex: Entidades iniciales `Event`, `Seat`, `Ticket`, `Order` y `User`, además de los enums `TicketType` y `Role`.
  Implementó `SeatState` con estados disponible, retenido y vendido.
  Implementó `OrderState` con estados pendiente, pagado, cancelado y reembolsado.
  Añadió pruebas unitarias para transiciones permitidas y rechazadas.
- Decisiones de diseño que tomó Codex: Los estados devuelven el siguiente objeto State, y las entidades delegan sus operaciones sin ramificaciones por nombre de estado. Los errores ilegales usan una excepción del dominio. Los valores `Money` y `DateTime` se representan con tipos simples para evitar introducir clases no declaradas por el UML.
- Riesgos o dudas que detectas tú mismo en tu código: `Seat.assignHolder` y `Seat.clearHolder` son públicos para que los estados puedan usarlos, así que otro código podría cambiar la retención sin pasar por State. TypeScript aún permite invocar esos métodos desde otras clases; conviene revisar una forma clara de limitar el acceso.
- [AUDITORÍA DE LA ESTUDIANTE] Errores o malas prácticas encontradas:
- [AUDITORÍA DE LA ESTUDIANTE] Corrección manual aplicada:
- [AUDITORÍA DE LA ESTUDIANTE] Justificación técnica:
- Decisiones de la estudiante incorporadas: la venta exige estado retenido y el mismo `userId`; se añadieron `Permission` y `UserProfile`; se sincronizó el UML con estos tipos y reglas.
- Cobertura ampliada: las pruebas recorren las 9 combinaciones de `SeatState`, las 12 combinaciones de `OrderState` y el intento de compra por un usuario distinto al titular.

## Fase 2: Patrones creacionales
- Prompt/instrucción recibida: Implementar Builder para los tres roles y Factory Method para los tres tipos de entrada, con pruebas y sin continuar a la Fase 3.
- Qué generó Codex: Añadió `UserBuilder`, `AttendeeBuilder`, `OrganizerBuilder`, `StaffBuilder` y `UserDirector`.
  Añadió `TicketFactory`, tres fábricas concretas y `TicketFactoryRegistry`.
  Añadió los subtipos de entrada del UML y vinculó cada entrada a su asiento.
  Registró las decisiones de credenciales y mantuvo el diagrama actualizado.
- Decisiones de diseño que tomó Codex: `UserDirector` coordina builders por interfaz y cada builder define el rol y sus permisos. `passwordHash` se recibe ya hasheado; el hash bcrypt corresponde a la capa de servicio. Cada fábrica recibe precio y beneficios configurados, evitando inventar valores de negocio. El registro elige fábricas mediante un mapa por `TicketType`, sin `switch`.
- Riesgos o dudas que detectas tú mismo en tu código: Los builders guardan datos mutables y `build()` puede producir datos incompletos si se invoca fuera del flujo del Director. El Director reutiliza builders, aunque cada creación vuelve a establecer sus campos. Las fábricas dependen de que la capa futura cargue precios y beneficios correctos. El constructor de `User` expone `passwordHash`; DTO y servicio deben impedir aceptar un hash suministrado por el cliente.
- [AUDITORÍA DE LA ESTUDIANTE] Errores o malas prácticas encontradas:
- [AUDITORÍA DE LA ESTUDIANTE] Corrección manual aplicada:
- [AUDITORÍA DE LA ESTUDIANTE] Justificación técnica:

## Fase 3: Strategy y Observer
- Prompt/instrucción recibida: Implementar estrategias de precios y descuentos, además del publicador y observadores de cambios de asiento.
- Qué generó Codex: Añadió `PricingStrategy` y sus políticas fija y dinámica con tope de precio.
  Añadió `DiscountStrategy` con políticas sin descuento, cupón y compra anticipada.
  Añadió `SeatEventPublisher`, `SeatObserver`, notificador simulado y contador de ventas.
  Añadió pruebas para precios, descuentos, suscripciones, publicación y métricas.
- Decisiones de diseño que tomó Codex: El precio dinámico usa el porcentaje de ocupación, sensibilidad configurable y multiplicador máximo configurable. Las tasas de descuentos se limitan al rango de cero a uno. `SeatChangedEvent` incluye un delta de ventas, así el observador suma métricas sin preguntar por estados. `DemandSnapshot` y `SeatChangedEvent` son tipos de datos.
- Riesgos o dudas que detectas tú mismo en tu código: Los precios son `number` y todavía no se define moneda ni redondeo financiero. El publicador notifica de forma síncrona; si un observador lanza error podría impedir que los siguientes reciban el evento. La futura capa de servicio debe calcular `salesDelta`, no aceptarlo del cliente.
- [AUDITORÍA DE LA ESTUDIANTE] Errores o malas prácticas encontradas:
- [AUDITORÍA DE LA ESTUDIANTE] Corrección manual aplicada:
- [AUDITORÍA DE LA ESTUDIANTE] Justificación técnica:

## Fase 4: Persistencia y servicios
- Prompt/instrucción recibida: Implementar repositorios por interfaz, adaptadores PostgreSQL y Redis, servicios de dominio, QR rotativo y verificación de concurrencia.
- Qué generó Codex: Añadió puertos de repositorio y adaptadores PostgreSQL con esquemas TypeORM.
  Añadió retenciones Redis atómicas con `SET NX PX` y liberación segura por titular.
  Añadió servicios de asientos, precios, órdenes, eventos, usuarios y tokens QR.
  Añadió el job de vencimiento y pruebas de integración para Redis y PostgreSQL.
- Decisiones de diseño que tomó Codex: Las ventas se guardan con comparación de versión y restricciones únicas. Las retenciones usan TTL y se limpian con un job. Las claves JWT y QR se configuran por entorno. Los repositorios concretos solo aparecen en infraestructura; los servicios reciben puertos.
- Riesgos o dudas que detectas tú mismo en tu código: La sincronización de esquema solo es adecuada para desarrollo; producción necesita migraciones. La métrica de ventas está en memoria y se reinicia con el backend. El job revisa asientos por evento y puede volverse costoso con inventarios grandes. La configuración TypeORM aún no define claves foráneas entre todas las tablas.
- [AUDITORÍA DE LA ESTUDIANTE] Errores o malas prácticas encontradas:
- [AUDITORÍA DE LA ESTUDIANTE] Corrección manual aplicada:
- [AUDITORÍA DE LA ESTUDIANTE] Justificación técnica:

## Fase 5: Facade y API REST
- Prompt/instrucción recibida: Implementar checkout, pagos mock y Stripe de prueba, controllers delgados, validación, JWT/roles, manejo de errores y Swagger.
- Qué generó Codex: Añadió `CheckoutFacade` con compra y clave idempotente.
  Añadió las pasarelas de pago simulada y Stripe, más DTOs con `class-validator`.
  Añadió controllers REST de autenticación, eventos, asientos, checkout y validación de QR.
  Añadió guards JWT/roles, filtro de errores de dominio, Swagger y pruebas HTTP.
- Decisiones de diseño que tomó Codex: El usuario autenticado proviene de JWT y no del cuerpo. Stripe solo se activa con una clave `sk_test_`; `mock` es el modo predeterminado. El hash nunca se devuelve en la respuesta de registro. Las claves idempotentes se comparan junto con un hash de la solicitud.
- Riesgos o dudas que detectas tú mismo en tu código: El mapa de idempotencia y el vínculo orden-pago viven en memoria, así que se pierden al reiniciar y no coordinan varias réplicas. El checkout de varios asientos confirma ventas una por una, por lo que un fallo a mitad puede exigir una transacción de inventario más amplia. Stripe usa USD fijo porque el UML representa `Money` como número. Los cupones no se cargan desde configuración y deben registrarse en `PricingService`.
- [AUDITORÍA DE LA ESTUDIANTE] Errores o malas prácticas encontradas:
- [AUDITORÍA DE LA ESTUDIANTE] Corrección manual aplicada:
- [AUDITORÍA DE LA ESTUDIANTE] Justificación técnica:

## Fase 6: View y tiempo real
- Prompt/instrucción recibida: Construir las vistas React del mapa de asientos, checkout y panel de organización; consumir REST y refrescar el mapa por WebSocket.
- Qué generó Codex: Añadió una interfaz adaptable con navegación para mapa, checkout y organización.
  Añadió selección de asientos, estados visibles, resumen y flujo de demostración local.
  Conectó el frontend a eventos, asientos, métricas, autenticación y checkout mediante `ApiClient`.
  Añadió `SeatMapGateway` con Socket.IO, la ruta pública de consulta del mapa y una suscripción a cambios.
- Decisiones de diseño que tomó Codex: La vista usa únicamente `ApiClient` para HTTP y Socket.IO. La consulta de asientos es pública para permitir explorar antes de iniciar sesión; retener y liberar requieren JWT. Los datos locales están identificados como demostración y no se mezclan con los eventos de la API. El checkout conserva su clave idempotente mientras la selección no cambie.
- Riesgos o dudas que detectas tú mismo en tu código: La vista muestra precios base y no consulta una cotización dinámica antes del pago, por lo que un evento real puede cobrar un monto ajustado por ocupación distinto del estimado en pantalla. Las métricas viven en memoria en el backend y el panel no recupera el historial anterior tras reiniciar el servidor. El modo de demostración usa cifras inventadas y debe mantenerse claramente etiquetado. El modal de acceso no ofrece registro, así que una cuenta debe crearse previamente desde la API. `ListSeatsQuery` es un DTO HTTP nuevo y `SeatMapItem` una proyección TypeScript; se propone confirmar su representación en el UML.
- [AUDITORÍA DE LA ESTUDIANTE] Errores o malas prácticas encontradas:
- [AUDITORÍA DE LA ESTUDIANTE] Corrección manual aplicada:
- [AUDITORÍA DE LA ESTUDIANTE] Justificación técnica:
