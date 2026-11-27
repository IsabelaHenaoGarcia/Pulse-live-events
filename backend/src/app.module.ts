// Módulo raíz de infraestructura; conecta configuración, TypeORM y Redis para NestJS.
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import Redis from 'ioredis';
import { DynamicDemandPricing } from './domain/patterns/strategy/dynamic-demand-pricing';
import { NoDiscount } from './domain/patterns/strategy/no-discount';
import { EmailNotifier } from './domain/patterns/observer/email-notifier';
import { SeatEventPublisher } from './domain/patterns/observer/seat-event-publisher';
import { SalesMetricsObserver } from './domain/patterns/observer/sales-metrics.observer';
import { AttendeeBuilder } from './domain/patterns/builder/attendee.builder';
import { OrganizerBuilder } from './domain/patterns/builder/organizer.builder';
import { StaffBuilder } from './domain/patterns/builder/staff.builder';
import { UserDirector } from './domain/patterns/builder/user.director';
import { SeatService } from './domain/services/seat.service';
import { PricingService } from './domain/services/pricing.service';
import { OrderService } from './domain/services/order.service';
import { EventService } from './domain/services/event.service';
import { UserService } from './domain/services/user.service';
import { QrTokenService } from './domain/services/qr-token.service';
import { DOMAIN_TOKENS } from './domain/tokens';
import { PostgresEventRepository } from './infrastructure/persistence/postgres/postgres-event.repository';
import { PostgresOrderRepository } from './infrastructure/persistence/postgres/postgres-order.repository';
import { PostgresSeatRepository } from './infrastructure/persistence/postgres/postgres-seat.repository';
import { PostgresUserRepository } from './infrastructure/persistence/postgres/postgres-user.repository';
import { EventSchema, OrderSchema, SeatSchema, TicketSchema, UserSchema } from './infrastructure/persistence/postgres/schemas';
import { RedisSeatHoldStore } from './infrastructure/persistence/redis/redis-seat-hold.store';
import Stripe from 'stripe';
import { MockPaymentGateway } from './domain/patterns/payment/mock-payment.gateway';
import { StripePaymentGateway } from './infrastructure/payments/stripe-payment.gateway';
import { PaymentGateway } from './domain/patterns/payment/payment-gateway';
import { CheckoutFacade } from './domain/services/checkout.facade';
import { TicketFactoryRegistry } from './domain/patterns/factory-method/ticket-factory.registry';
import { GeneralTicketFactory } from './domain/patterns/factory-method/general-ticket.factory';
import { VipTicketFactory } from './domain/patterns/factory-method/vip-ticket.factory';
import { BoxTicketFactory } from './domain/patterns/factory-method/box-ticket.factory';
import { TicketType } from './domain/enums/ticket-type.enum';
import { DomainExceptionFilter } from './presentation/http/domain-exception.filter';
import { JwtAuthGuard } from './presentation/http/auth/jwt-auth.guard';
import { RolesGuard } from './presentation/http/auth/roles.guard';
import { AuthController } from './presentation/http/controllers/auth.controller';
import { EventController } from './presentation/http/controllers/event.controller';
import { SeatController } from './presentation/http/controllers/seat.controller';
import { CheckoutController } from './presentation/http/controllers/checkout.controller';
import { TicketController } from './presentation/http/controllers/ticket.controller';
import { SeatHoldExpiryJob } from './domain/services/seat-hold-expiry.job';
import { SeatMapGateway } from './presentation/websocket/seat-map.gateway';

@Module({
  controllers: [AuthController, EventController, SeatController, CheckoutController, TicketController],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([EventSchema, OrderSchema, SeatSchema, TicketSchema, UserSchema]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.get<string>('DATABASE_URL'),
        autoLoadEntities: true,
        synchronize: config.get<string>('NODE_ENV') !== 'production',
      }),
    }),
  ],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new Redis(config.get<string>('REDIS_URL') ?? 'redis://localhost:6379'),
    },
    PostgresSeatRepository,
    PostgresOrderRepository,
    PostgresEventRepository,
    PostgresUserRepository,
    { provide: DOMAIN_TOKENS.seatRepository, useExisting: PostgresSeatRepository },
    { provide: DOMAIN_TOKENS.orderRepository, useExisting: PostgresOrderRepository },
    { provide: DOMAIN_TOKENS.eventRepository, useExisting: PostgresEventRepository },
    { provide: DOMAIN_TOKENS.userRepository, useExisting: PostgresUserRepository },
    RedisSeatHoldStore,
    { provide: DOMAIN_TOKENS.seatHoldStore, useExisting: RedisSeatHoldStore },
    SeatService,
    SeatHoldExpiryJob,
    SeatMapGateway,
    PricingService,
    OrderService,
    EventService,
    UserService,
    QrTokenService,
    CheckoutFacade,
    JwtAuthGuard,
    RolesGuard,
    DomainExceptionFilter,
    AttendeeBuilder,
    OrganizerBuilder,
    StaffBuilder,
    {
      provide: UserDirector,
      useFactory: (attendee: AttendeeBuilder, organizer: OrganizerBuilder, staff: StaffBuilder) =>
        new UserDirector(attendee, organizer, staff),
      inject: [AttendeeBuilder, OrganizerBuilder, StaffBuilder],
    },
    EmailNotifier,
    SalesMetricsObserver,
    {
      provide: SeatEventPublisher,
      useFactory: (email: EmailNotifier, metrics: SalesMetricsObserver, gateway: SeatMapGateway) => {
        const publisher = new SeatEventPublisher();
        publisher.subscribe(email);
        publisher.subscribe(metrics);
        publisher.subscribe(gateway);
        return publisher;
      },
      inject: [EmailNotifier, SalesMetricsObserver, SeatMapGateway],
    },
    { provide: DOMAIN_TOKENS.salesMetricsObserver, useExisting: SalesMetricsObserver },
    {
      provide: DOMAIN_TOKENS.pricingStrategy,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new DynamicDemandPricing(
        Number(config.get<string>('MAX_PRICE_MULTIPLIER') ?? 2),
        Number(config.get<string>('FULL_DEMAND_INCREASE') ?? 1),
      ),
    },
    { provide: DOMAIN_TOKENS.defaultDiscount, useClass: NoDiscount },
    { provide: DOMAIN_TOKENS.couponDiscounts, useFactory: () => new Map() },
    {
      provide: DOMAIN_TOKENS.basePrices,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new Map([
        ['GENERAL', Number(config.get<string>('BASE_PRICE_GENERAL') ?? 0)],
        ['VIP', Number(config.get<string>('BASE_PRICE_VIP') ?? 0)],
        ['BOX', Number(config.get<string>('BASE_PRICE_BOX') ?? 0)],
      ]),
    },
    { provide: DOMAIN_TOKENS.jwtSecret, inject: [ConfigService], useFactory: (config: ConfigService) => config.get<string>('JWT_SECRET') ?? '' },
    { provide: DOMAIN_TOKENS.qrSecret, inject: [ConfigService], useFactory: (config: ConfigService) => config.get<string>('QR_SECRET') ?? '' },
    { provide: DOMAIN_TOKENS.seatHoldTtl, inject: [ConfigService], useFactory: (config: ConfigService) => Number(config.get<string>('SEAT_HOLD_TTL_MS') ?? 300000) },
    {
      provide: 'GENERAL_TICKET_FACTORY',
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new GeneralTicketFactory(
        Number(config.get<string>('BASE_PRICE_GENERAL') ?? 0), ['Acceso general'],
      ),
    },
    {
      provide: 'VIP_TICKET_FACTORY',
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new VipTicketFactory(
        Number(config.get<string>('BASE_PRICE_VIP') ?? 0), ['Acceso VIP'],
      ),
    },
    {
      provide: 'BOX_TICKET_FACTORY',
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new BoxTicketFactory(
        Number(config.get<string>('BASE_PRICE_BOX') ?? 0), ['Acceso a palco'],
      ),
    },
    {
      provide: TicketFactoryRegistry,
      inject: ['GENERAL_TICKET_FACTORY', 'VIP_TICKET_FACTORY', 'BOX_TICKET_FACTORY'],
      useFactory: (general: GeneralTicketFactory, vip: VipTicketFactory, box: BoxTicketFactory) => {
        return new TicketFactoryRegistry(new Map([
          [TicketType.GENERAL, general], [TicketType.VIP, vip], [TicketType.BOX, box],
        ]));
      },
    },
    {
      provide: DOMAIN_TOKENS.demandSnapshot,
      inject: [DOMAIN_TOKENS.seatRepository],
      useFactory: (repository: import('./domain/repositories/seat.repository').SeatRepository) => async (eventId: string) => {
        const seats = await repository.findByEvent(eventId);
        const soldCount = seats.filter((seat) => seat.getStatus() === 'SOLD').length;
        return { occupancyPercentage: seats.length === 0 ? 0 : (soldCount / seats.length) * 100 };
      },
    },
    { provide: DOMAIN_TOKENS.idempotencyStore, useFactory: () => new Map() },
    {
      provide: DOMAIN_TOKENS.stripeSecretKey,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => config.get<string>('STRIPE_SECRET_KEY') ?? '',
    },
    {
      provide: DOMAIN_TOKENS.stripeClient,
      inject: [DOMAIN_TOKENS.stripeSecretKey],
      useFactory: (secretKey: string) => secretKey.startsWith('sk_test_') ? new Stripe(secretKey) : null,
    },
    {
      provide: StripePaymentGateway,
      inject: [DOMAIN_TOKENS.stripeClient],
      useFactory: (stripe: Stripe | null) => stripe ? new StripePaymentGateway(stripe) : null,
    },
    MockPaymentGateway,
    {
      provide: DOMAIN_TOKENS.paymentGateway,
      inject: [ConfigService, MockPaymentGateway, StripePaymentGateway],
      useFactory: (config: ConfigService, mock: MockPaymentGateway, stripe: StripePaymentGateway | null): PaymentGateway => {
        const gateways = new Map<string, PaymentGateway>([['mock', mock]]);
        if (stripe) gateways.set('stripe_test', stripe);
        const selected = gateways.get(config.get<string>('PAYMENT_MODE') ?? 'mock');
        if (!selected) throw new Error('PAYMENT_MODE no es válido o falta una clave Stripe de prueba.');
        return selected;
      },
    },
  ],
})
export class AppModule {}
