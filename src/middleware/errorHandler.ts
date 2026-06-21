/**
 * Centralised 404 + error handlers.
 */
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Resource not found.' });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  const status = err.status || 500;
  logger.error(err.message || String(err));
  if (!env.isProd) logger.debug(err.stack || '');
  res.status(status).json({ error: status === 500 && env.isProd ? 'Internal server error.' : err.message || 'Server error.' });
}
