/**
 * Twilio client (created lazily).
 */
import { env } from './env';

export function getTwilioClient() {
  if (!env.twilio.enabled) return null;
  // lazy require so the app boots even if twilio isn't installed
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const twilio = require('twilio');
  return twilio(env.twilio.accountSid, env.twilio.authToken);
}

export const twilioConfigured = env.twilio.enabled;
export default getTwilioClient;
