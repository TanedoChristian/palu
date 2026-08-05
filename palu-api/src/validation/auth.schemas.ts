import { z } from 'zod';

export const sendOtpSchema = z.object({
  phone: z.string().min(8),
  purpose: z.enum(['register', 'login']),
});

export const registerSchema = z.object({
  username: z.string().min(2).max(64),
  email: z.string().email(),
  phone: z.string().min(8),
  firstName: z.string().min(1).max(128),
  lastName: z.string().min(1).max(128),
  password: z.string().min(8).max(256),
  smsCode: z.string().length(6),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const loginPhoneSchema = z.object({
  phone: z.string().min(8),
  smsCode: z.string().length(6),
});
