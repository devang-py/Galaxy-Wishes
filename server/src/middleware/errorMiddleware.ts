import type { NextFunction, Request, Response } from 'express';

interface AppError extends Error {
  code?: string;
  statusCode?: number;
  status?: number;
  type?: string;
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Route not found' });
}

export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  if (err.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload is too large' });
    return;
  }

  if (err.code === '23505') {
    res.status(409).json({ error: 'Resource already exists' });
    return;
  }

  if (err.code === '22P02') {
    res.status(400).json({ error: 'Invalid input syntax' });
    return;
  }

  const statusCode = err.statusCode ?? err.status ?? 500;
  const message = statusCode >= 500 ? 'Internal server error' : err.message;

  if (statusCode >= 500) {
    console.error('[server error]', err);
  }

  res.status(statusCode).json({ error: message });
}
