// Puerto del Model; abstrae el guardado de órdenes frente a su almacenamiento.
export interface OrderRepository {
  // Busca una orden o falla si no existe.
  findById(id: string): Promise<import('../entities/order.entity').Order>;
  // Guarda la orden respetando la versión cargada.
  save(order: import('../entities/order.entity').Order): Promise<void>;
}
