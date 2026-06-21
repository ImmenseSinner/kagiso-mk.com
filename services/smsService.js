/**
 * SMS service (Twilio).
 * Used to send proof-of-purchase confirmations and OTPs to a customer's
 * cell phone. Degrades gracefully: if Twilio is not configured, the message
 * is logged to the console instead.
 */
const env = require('../config/env');
const log = require('../utils/logger');
const { normalisePhone } = require('../utils/helpers');

let client = null;
function getClient() {
  if (client) return client;
  if (!env.twilio.enabled) return null;
  // Require lazily so the app starts even if twilio isn't installed.
  const twilio = require('twilio');
  client = twilio(env.twilio.accountSid, env.twilio.authToken);
  return client;
}

async function sendSms(to, body) {
  const phone = normalisePhone(to);
  if (!phone) return { success: false, error: 'Invalid phone number' };

  const c = getClient();
  if (!c) {
    log.warn('SMS not sent (Twilio not configured). Logged message below.', {
      to: phone,
      body: body.slice(0, 160),
    });
    return { success: true, dev: true };
  }

  try {
    const msg = await c.messages.create({
      body,
      from: env.twilio.phoneNumber,
      to: `+${phone}`,
    });
    log.info('SMS sent', { to: phone, sid: msg.sid });
    return { success: true, sid: msg.sid };
  } catch (err) {
    log.error('SMS send failed', { to: phone, error: err.message });
    return { success: false, error: err.message };
  }
}

/** Proof-of-purchase SMS confirmation. */
function sendProofOfPurchaseSms({ phone, orderNumber, total }) {
  const body = `${env.appName}: Payment received. Order ${orderNumber}. Total ${total}. Keep this as your proof of purchase. Thank you!`;
  return sendSms(phone, body);
}

/** OTP SMS. */
function sendOtpSms({ phone, code }) {
  const body = `${env.appName}: Your verification code is ${code}. It expires in 10 minutes.`;
  return sendSms(phone, body);
}

/** Appointment confirmation SMS with the 10-digit code. */
function sendAppointmentSms({ phone, code, date, time }) {
  const body = `${env.appName}: Appointment requested for ${date} at ${time}. Your booking code is ${code}. Keep it safe.`;
  return sendSms(phone, body);
}

module.exports = {
  sendSms,
  sendProofOfPurchaseSms,
  sendOtpSms,
  sendAppointmentSms,
  isConfigured: () => env.twilio.enabled,
};
