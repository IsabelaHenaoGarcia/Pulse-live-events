// Gateway del Controller; difunde los cambios de asiento a los clientes conectados.
// Implementa SeatObserver para recibir eventos sin acoplar el dominio a Socket.IO.
import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SeatChangedEvent } from '../../domain/types';
import { SeatObserver } from '../../domain/patterns/observer/seat-observer';

@WebSocketGateway({ cors: { origin: true }, namespace: '/seat-map' })
export class SeatMapGateway implements SeatObserver, OnGatewayConnection, OnGatewayDisconnect {
  // Conserva el servidor Socket.IO que Nest crea para este gateway.
  @WebSocketServer()
  private server!: Server;

  // Registra el identificador de conexión para depuración local.
  handleConnection(client: Socket): void {
    console.info(`Mapa conectado: ${client.id}`);
  }

  // Registra el cierre de conexión para depuración local.
  handleDisconnect(client: Socket): void {
    console.info(`Mapa desconectado: ${client.id}`);
  }

  // Envía al mapa cada cambio ya persistido por el servicio de asientos.
  onSeatChanged(event: SeatChangedEvent): void {
    this.server.emit('seat.changed', event);
  }
}
