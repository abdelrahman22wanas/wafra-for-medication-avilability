import type { NextFunction, Request, Response } from 'express';

/**
 * Headers every API answer carries. Answers can hold personal data, so nothing is cached unless a route says so.
 * The web pages set their own in apps/web/next.config.ts.
 */
export function responseHeaders(_req: Request, res: Response, next: NextFunction) {
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');
  next();
}
