export interface Violation {
  field: string;
  message: string;
}

/** Erro de aplicacao, mapeado para RFC 9457 pelo middleware de erros. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly title: string,
    detail: string,
    public readonly violations?: Violation[]
  ) {
    super(detail);
  }
  get detail(): string {
    return this.message;
  }
}

export const badRequest = (detail: string, violations?: Violation[]) =>
  new AppError(400, 'Bad Request', detail, violations);
export const notFound = (detail: string) => new AppError(404, 'Not Found', detail);
export const conflict = (detail: string) => new AppError(409, 'Conflict', detail);
export const unprocessable = (detail: string, violations?: Violation[]) =>
  new AppError(422, 'Unprocessable Entity', detail, violations);
