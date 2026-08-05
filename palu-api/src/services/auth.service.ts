import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';
import { normalizePhone } from '../utils/phone.js';
import type { UserPublic } from '../types/user.js';
import { toPublicUser, toPublicUserSafe } from '../types/user.js';
import * as userService from './user.service.js';
import * as otpService from './otp.service.js';
import { sendSms } from './sms.service.js';

const BCRYPT_ROUNDS = 12;

export interface AuthTokens {
  token: string;
  expiresIn: string;
}

export interface AuthResult {
  user: UserPublic;
  auth: AuthTokens;
}

function signToken(userId: string): AuthTokens {
  const expiresIn = env.jwtExpiresIn;
  const token = jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn,
  } as SignOptions);
  return { token, expiresIn };
}

export async function register(input: {
  username: string;
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  password: string;
  smsCode: string;
}): Promise<AuthResult> {
  const phoneE164 = normalizePhone(input.phone);

  const otpOk = await otpService.verifySmsChallenge(phoneE164, 'register', input.smsCode);
  if (!otpOk) {
    throw new HttpError(400, 'Invalid or expired SMS code');
  }

  const [byEmail, byUser, byPhone] = await Promise.all([
    userService.findUserByEmail(input.email),
    userService.findUserByUsername(input.username),
    userService.findUserByPhone(phoneE164),
  ]);
  if (byEmail) throw new HttpError(409, 'Email already registered');
  if (byUser) throw new HttpError(409, 'Username already taken');
  if (byPhone) throw new HttpError(409, 'Phone number already registered');

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const row = await userService.createUser({
    username: input.username,
    email: input.email,
    phone: phoneE164,
    firstName: input.firstName,
    lastName: input.lastName,
    passwordHash,
  });

  return { user: toPublicUserSafe(row), auth: signToken(row.id) };
}

export async function login(input: { email: string; password: string }): Promise<AuthResult> {
  const user = await userService.findUserByEmail(input.email);
  if (!user) {
    throw new HttpError(401, 'Invalid email or password');
  }

  const match = await bcrypt.compare(input.password, user.password_hash);
  if (!match) {
    throw new HttpError(401, 'Invalid email or password');
  }

  return {
    user: toPublicUser(user),
    auth: signToken(user.id),
  };
}

export async function loginWithPhone(input: { phone: string; smsCode: string }): Promise<AuthResult> {
  const phoneE164 = normalizePhone(input.phone);

  const otpOk = await otpService.verifySmsChallenge(phoneE164, 'login', input.smsCode);
  if (!otpOk) {
    throw new HttpError(400, 'Invalid or expired SMS code');
  }

  const user = await userService.findUserByPhone(phoneE164);
  if (!user) {
    throw new HttpError(404, 'No account for this phone number');
  }

  return {
    user: toPublicUser(user),
    auth: signToken(user.id),
  };
}

export async function sendOtp(input: { phone: string; purpose: otpService.OtpPurpose }): Promise<void> {
  const phoneE164 = normalizePhone(input.phone);

  if (input.purpose === 'register') {
    const existing = await userService.findUserByPhone(phoneE164);
    if (existing) {
      throw new HttpError(409, 'Phone already registered');
    }
  } else {
    const existing = await userService.findUserByPhone(phoneE164);
    if (!existing) {
      throw new HttpError(404, 'No account for this phone number');
    }
  }

  const code = await otpService.createSmsChallenge(phoneE164, input.purpose);
  await sendSms(phoneE164, `Your Palu code is ${code}. It expires in 10 minutes.`);
}
