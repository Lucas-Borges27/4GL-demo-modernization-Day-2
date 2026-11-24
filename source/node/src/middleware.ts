import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodTypeAny } from 'zod';
import { AppError, Violation } from './errors';

/** Erros no formato RFC 9457: { title, status, detail, timestamp } + violations por campo. */
export function problem(res: Response, status: number, title: string, detail: string, violations?: Violation[]) {
  const body: Record<string, unknown> = { title, status, detail, timestamp: new Date().toISOString() };
  if (violations && violations.length) body.violations = violations;
  res.status(status).type('application/problem+json').json(body);
}

export function notFoundHandler(req: Request, res: Response) {
  problem(res, 404, 'Not Found', `Resource ${req.method} ${req.originalUrl} not found`);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) return problem(res, err.status, err.title, err.detail, err.violations);
  if (err?.type === 'entity.parse.failed') return problem(res, 400, 'Bad Request', 'Malformed JSON body');
  console.error(err);
  problem(res, 500, 'Internal Server Error', 'Unexpected error while processing the request');
}

export function zodToAppError(e: ZodError): AppError {
  const violations: Violation[] = e.issues.map((i) => ({
    field: i.path.join('.') || '(root)',
    message: i.message
  }));
  return new AppError(400, 'Bad Request', 'Request validation failed', violations);
}

/** Valida e devolve os dados tipados; falha vira 400 com violations por campo. */
export function parse<T extends ZodTypeAny>(schema: T, data: unknown): ReturnType<T['parse']> {
  const r = schema.safeParse(data);
  if (!r.success) throw zodToAppError(r.error);
  return r.data;
}
