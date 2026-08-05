import dotenv from 'dotenv';

dotenv.config();

function required(name: string): string {
  const v = process.env[name];
  if (v === undefined || v === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  /** Optional base URL for web join links (no trailing slash), e.g. https://app.example.com */
  publicWebJoinBase: (process.env.PUBLIC_WEB_JOIN_BASE ?? '').replace(/\/$/, ''),
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID ?? '',
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN ?? '',
  twilioMessagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID ?? '',
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER ?? '',
  smsDryRun: process.env.SMS_DRY_RUN === 'true' || process.env.SMS_DRY_RUN === '1',
} as const;
