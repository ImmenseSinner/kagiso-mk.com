/**
 * SMS service (Twilio) — proof-of-purchase, OTP and appointment messages.
 * Logs to console when Twilio isn't configured.
 */
import { getTwilioClient, twilioConfigured } from '../config/twilio';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { normalisePhone } from '../utils/generateCode';

export async function sendSms(to: string, body: string) {
  const phone = normalisePhone(to);
  if (!phone) return { success: false, error: 'Invalid phone number' };
  const client = getTwilioClient();
  if (!client) {
    logger.warn('SMS not sent (Twilio not configured). Logged below.', { to: phone, body: body.slice(0, 120) });
    return { success: true, dev: true };
  }
  try {
    const msg = await client.messages.create({ body, from: env.twilio.phoneNumber, to: `+${phone}` });
    logger.info('SMS sent', { to: phone, sid: msg.sid });
    return { success: true };
  } catch (err: any) {
    logger.error('SMS send failed', { to: phone, error: err.message });
    return { success: false, error: err.message };
  }
}

export function sendProofOfPurchaseSms(phone: string, orderNumber: string, total: number, currency: string) {
  return sendSms(phone, `${env.appName}: Payment received. Order ${orderNumber}. Total ${currency} ${total.toFixed(2)}. Keep as proof of purchase. Thank you!`);
}

export function sendOtpSms(phone: string, code: string) {
  return sendSms(phone, `${env.appName}: Your verification code is ${code}. Expires in 10 minutes.`);
}

export function sendAppointmentSms(phone: string, code: string, date: string, time: string) {
  return sendSms(phone, `${env.appName}: Appointment requested for ${date} at ${time}. Booking code ${code}. Keep it safe.`);
}

export const isSmsConfigured = twilioConfigured;
