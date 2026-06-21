/**
 * Nodemailer transport (created lazily).
 * Returns null when SMTP isn't configured so callers can fall back to logging.
 */
import nodemailer, { Transporter } from 'nodemailer';
import { env } from './env';

let transporter: Transporter | null = null;

export function getTransporter(): Transporter | null {
  if (transporter) return transporter;
  if (!env.smtp.enabled) return null;
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });
  return transporter;
}

export const emailConfigured = env.smtp.enabled;
export default getTransporter;
