import nodemailer from 'nodemailer';
import { env } from './env';

let transporter: nodemailer.Transporter | null = null;

export function getTransporter() {
  if (transporter) return transporter;

  // Check if SMTP credentials are present
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    console.warn('SMTP not configured – email sending will be logged to console.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || 587,
    secure: env.SMTP_SECURE === 'true',   // true for port 465, false for other ports
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
    tls: {
      // Optional: if your server uses self-signed certs, set rejectUnauthorized: false
      // rejectUnauthorized: false
    },
  });

  // Verify connection (optional)
  transporter.verify((error) => {
    if (error) {
      console.error('SMTP verification failed:', error);
    } else {
      console.log('SMTP ready to send emails');
    }
  });

  return transporter;
}

export const emailConfigured = () => !!getTransporter();