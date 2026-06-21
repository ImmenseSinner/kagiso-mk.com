/**
 * Centralised environment configuration.
 * Loads .env, applies sensible defaults, and validates that the truly
 * required variables exist. Optional integrations (PayPal, Twilio, SMTP,
 * OpenAI) are detected individually so the app can run with whatever the
 * deployer has configured.
 */
require('dotenv').config();

const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'SESSION_SECRET'];
const missing = required.filter((k) => !process.env[k]);

if (missing.length) {
  // We warn rather than crash so that `npm run migrate` can still print help.
  console.warn(
    `\n⚠️  Missing required environment variables: ${missing.join(', ')}.\n` +
      `   Copy .env.example to .env and fill them in.\n`
  );
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: (process.env.NODE_ENV || '').toLowerCase() === 'production',
  port: parseInt(process.env.PORT || '3000', 10),
  appName: process.env.APP_NAME || "KG's Computer Services",
  baseUrl: (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, ''),

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'kgs_computer_services',
    ssl: String(process.env.DB_SSL || 'false').toLowerCase() === 'true',
  },

  session: {
    secret: process.env.SESSION_SECRET || 'dev-insecure-secret-change-me',
  },

  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || "KG's Computer Services <no-reply@kgs.local>",
    /** true only when an SMTP host + user are configured */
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
    webhookId: process.env.PAYPAL_WEBHOOK_ID || '',
    currency: process.env.PAYPAL_CURRENCY || 'ZAR',
    enabled: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
    /** PayPal API base URL for the selected mode */
    get apiBase() {
      return this.mode === 'live'
        ? 'https://api-m.paypal.com'
        : 'https://api-m.sandbox.paypal.com';
    },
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
    address: 'Ext 3, Phatsima, Rustenburg, 0351, South Africa',
  },
};

module.exports = env;
