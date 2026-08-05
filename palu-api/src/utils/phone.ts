import { HttpError } from './httpError.js';

/** Normalize to E.164-style: leading + and digits. */
export function normalizePhone(raw: string): string {
  const trimmed = String(raw).trim();
  const digits = trimmed.replace(/\s+/g, '');
  if (digits.startsWith('+')) {
    const rest = digits.slice(1).replace(/\D/g, '');
    return `+${rest}`;
  }
  const only = digits.replace(/\D/g, '');
  if (only.length < 8) {
    throw new HttpError(400, 'Invalid phone number');
  }
  return `+${only}`;
}
