// Excepción del Model para informar una operación que el dominio no permite.
export class DomainException extends Error {
  readonly code: string;

  // Crea un error con un mensaje entendible para registrar y traducir después en HTTP.
  constructor(message: string, code = 'INVALID_STATE_TRANSITION') {
    super(message);
    this.name = DomainException.name;
    this.code = code;
  }
}
