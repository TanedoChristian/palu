import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(new HttpError(401, 'Missing or invalid authorization'));
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(new HttpError(401, 'Missing or invalid authorization'));
    return;
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (typeof payload !== 'object' || payload === null) {
      next(new HttpError(401, 'Invalid token'));
      return;
    }
    const sub = 'sub' in payload && typeof payload.sub === 'string' ? payload.sub : undefined;
    if (!sub) {
      next(new HttpError(401, 'Invalid token'));
      return;
    }
    req.userId = sub;
    next();
  } catch {
    next(new HttpError(401, 'Invalid or expired token'));
  }
}
