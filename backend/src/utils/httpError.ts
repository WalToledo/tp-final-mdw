// Error con código HTTP. Los controladores lo lanzan y el middleware de errores
// lo transforma en la respuesta JSON correspondiente (400, 401, 403, 404, 409...).
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}
