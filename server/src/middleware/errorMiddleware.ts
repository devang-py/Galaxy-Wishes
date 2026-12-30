import type { NextFunction, Request, Response } from 'express';

interface AppError extends Error {
  code?: string;
  statusCode?: number;
  status?: number;
  type?: string;
}

const DB_UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'ECONNRESET',
  '57P01',
  '57P02',
  '57P03',
  '08000',
  '08001',
  '08003',
  '08006',
  '53300',
]);

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Route not found' });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const appErr = (err && typeof err === 'object' ? err : {}) as AppError;

  if (appErr.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  if (appErr.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload is too large' });
    return;
  }

  if (appErr.code === '23505') {
    res.status(409).json({ error: 'Resource already exists' });
    return;
  }

  if (appErr.code === '23503') {
    res.status(400).json({ error: 'Referenced resource does not exist' });
    return;
  }

  if (appErr.code === '22P02') {
    res.status(400).json({ error: 'Invalid input syntax' });
    return;
  }

  if (appErr.code && DB_UNAVAILABLE_CODES.has(appErr.code)) {
    console.error('[db error]', appErr.code, appErr.message);
    res.status(503).json({ error: 'Service temporarily unavailable. Please try again.' });
    return;
  }

  const statusCode =
    typeof appErr.statusCode === 'number'
      ? appErr.statusCode
      : typeof appErr.status === 'number'
        ? appErr.status
        : 500;
  const message =
    statusCode >= 500
      ? 'Internal server error'
      : appErr.message || 'Request failed';

  if (statusCode >= 500) {
    console.error('[server error]', err);
  }

  res.status(statusCode).json({ error: message });
}
