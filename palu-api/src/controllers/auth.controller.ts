import type { Request, Response, NextFunction } from 'express';
import type { z } from 'zod';
import * as authService from '../services/auth.service.js';
import {
  sendOtpSchema,
  registerSchema,
  loginSchema,
  loginPhoneSchema,
} from '../validation/auth.schemas.js';
import { HttpError } from '../utils/httpError.js';

function parseBody<T>(schema: z.ZodType<T>, req: Request): T {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const first = result.error.issues[0];
    const msg = first ? `${first.path.join('.')}: ${first.message}` : 'Invalid body';
    throw new HttpError(400, msg);
  }
  return result.data;
}

export async function sendOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = parseBody(sendOtpSchema, req);
    await authService.sendOtp(body);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = parseBody(registerSchema, req);
    const result = await authService.register(body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = parseBody(loginSchema, req);
    const result = await authService.login(body);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function loginPhone(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = parseBody(loginPhoneSchema, req);
    const result = await authService.loginWithPhone(body);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
