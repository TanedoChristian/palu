import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { pool } from '../config/db.js';

const OTP_TTL_MS = 10 * 60 * 1000;

export type OtpPurpose = 'register' | 'login';

function generateSixDigitCode(): string {
  return String(crypto.randomInt(100_000, 1_000_000));
}

/**
 * Stores a challenge; returns the plain code (for SMS body only — never send to client in API responses).
 */
export async function createSmsChallenge(
  phoneE164: string,
  purpose: OtpPurpose
): Promise<string> {
  const code = generateSixDigitCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await pool.query(`DELETE FROM sms_otp_challenges WHERE phone = $1 AND purpose = $2`, [
    phoneE164,
    purpose,
  ]);

  await pool.query(
    `INSERT INTO sms_otp_challenges (phone, purpose, code_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [phoneE164, purpose, codeHash, expiresAt]
  );

  return code;
}

export async function verifySmsChallenge(
  phoneE164: string,
  purpose: OtpPurpose,
  plainCode: string
): Promise<boolean> {
  const { rows } = await pool.query<{
    id: string;
    code_hash: string;
    expires_at: Date;
  }>(
    `SELECT id, code_hash, expires_at FROM sms_otp_challenges
     WHERE phone = $1 AND purpose = $2
     ORDER BY created_at DESC
     LIMIT 1`,
    [phoneE164, purpose]
  );

  const row = rows[0];
  if (!row) {
    return false;
  }

  if (new Date(row.expires_at) < new Date()) {
    await pool.query(`DELETE FROM sms_otp_challenges WHERE id = $1`, [row.id]);
    return false;
  }

  const ok = await bcrypt.compare(String(plainCode).trim(), row.code_hash);
  if (ok) {
    await pool.query(`DELETE FROM sms_otp_challenges WHERE id = $1`, [row.id]);
  }
  return ok;
}
