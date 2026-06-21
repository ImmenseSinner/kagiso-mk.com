/**
 * Centralised environment configuration.
 * Validates required vars and exposes typed config + feature flags so the app
 * can run even when optional integrations aren't configured yet.
 */


import dotenv from 'dotenv';
dotenv.config();

const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  // eslint-disable-next-line no-console
  console.warn(
    `\n⚠️  Missing required env vars: ${missing.join(', ')}.\n` +
      `   Copy .env.example to .env and fill them in.\n`
  );
}

function bool(v?: string) {
  return String(v || 'false').toLowerCase() === 'true';
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: (process.env.NODE_ENV || 'development') === 'production',
  port: parseInt(process.env.PORT || '5000', 10),
  appName: process.env.APP_NAME || "KG's Computer Services",
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'kgs_computer_services',
    dialect: (process.env.DB_DIALECT || 'mysql') as 'mysql',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-insecure-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: bool(process.env.SMTP_SECURE),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || "KG's Computer Services <no-reply@kgs.local>",
    enabled: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
  },

  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    phoneNumber: process.env.TWILIO_PHONE_NUMBER || '',
    enabled: Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
        process.env.TWILIO_AUTH_TOKEN &&
        process.env.TWILIO_PHONE_NUMBER
    ),
  },

  paypal: {
    mode: (process.env.PAYPAL_MODE || 'sandbox').toLowerCase(),
    clientId: process.env.PAYPAL_CLIENT_ID || '',
    clientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
    currency: process.env.PAYPAL_CURRENCY || 'ZAR',
    enabled: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
  },

  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    enabled: Boolean(process.env.OPENAI_API_KEY),
  },

  business: {
    whatsapp: process.env.BUSINESS_WHATSAPP || '27671156426',
    phone: process.env.BUSINESS_PHONE || '27671156426',
    email: process.env.BUSINESS_EMAIL || 'kgscomputerservices@gmail.com',
    address: process.env.BUSINESS_ADDRESS || 'Ext 3, Phatsima, Rustenburg, 0351, South Africa',
  },
};

export default env;
