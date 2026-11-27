// Adaptador Redis del Model; realiza la retención atómica solicitada por SeatHoldStore.
// SET NX PX garantiza que solo una petición gane y que el bloqueo expire con TTL.
import { Inject, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { SeatHoldStore } from '../../../domain/repositories/seat-hold.store';

export class RedisSeatHoldStore implements SeatHoldStore, OnModuleDestroy {
  // Recibe el cliente Redis registrado por la configuración de NestJS.
  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {}

  // Ejecuta SET NX PX para retener el asiento de forma atómica y temporal.
  async tryHold(seatId: string, userId: string, ttlMilliseconds: number): Promise<boolean> {
    const result = await this.redis.call('SET', this.keyFor(seatId), userId, 'NX', 'PX', ttlMilliseconds);
    return result === 'OK';
  }

  // Borra la clave de retención del asiento.
  async release(seatId: string, expectedUserId?: string): Promise<void> {
    if (expectedUserId === undefined) {
      await this.redis.del(this.keyFor(seatId));
      return;
    }
    const script = "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end";
    await this.redis.eval(script, 1, this.keyFor(seatId), expectedUserId);
  }

  // Lee el titular de la retención mientras su TTL siga activo.
  async holderOf(seatId: string): Promise<string | null> {
    return this.redis.get(this.keyFor(seatId));
  }

  // Forma la clave estable que comparte el servicio de asientos.
  private keyFor(seatId: string): string {
    return `seat:${seatId}`;
  }

  // Cierra el cliente compartido cuando NestJS apaga el módulo.
  async onModuleDestroy(): Promise<void> {
    if (this.redis.status !== 'end') await this.redis.quit();
  }
}
