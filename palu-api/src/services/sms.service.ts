import twilio from 'twilio';
import { env } from '../config/env.js';

/** Sends an SMS. When SMS_DRY_RUN is true or Twilio is not configured, logs only. */
export async function sendSms(toPhoneE164: string, body: string): Promise<void> {
  if (env.smsDryRun || !env.twilioAccountSid || !env.twilioAuthToken) {
    console.info(`[sms] dry-run to=${toPhoneE164}\n${body}`);
    return;
  }

  const client = twilio(env.twilioAccountSid, env.twilioAuthToken);

  if (env.twilioMessagingServiceSid) {
    await client.messages.create({
      to: toPhoneE164,
      body,
      messagingServiceSid: env.twilioMessagingServiceSid,
    });
    return;
  }

  if (!env.twilioFromNumber) {
    console.warn('[sms] No TWILIO_MESSAGING_SERVICE_SID or TWILIO_FROM_NUMBER; logging only.');
    console.info(`[sms] to=${toPhoneE164}\n${body}`);
    return;
  }

  await client.messages.create({
    to: toPhoneE164,
    body,
    from: env.twilioFromNumber,
  });
}
