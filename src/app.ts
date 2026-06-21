/**
 * Express application entry point.
 * Wires security middleware, routes, error handling, and the DB connection.
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { connectDatabase } from './config/database';
import { logger } from './utils/logger';
import { notFound, errorHandler } from './middleware/errorHandler';


import serviceRoutes from './routes/serviceRoutes';
import orderRoutes from './routes/orderRoutes';
import paymentRoutes from './routes/paymentRoutes';
import appointmentRoutes from './routes/appointmentRoutes';
import chatRoutes from './routes/chatRoutes';
import newsletterRoutes from './routes/newsletterRoutes';

const app = express();

// Trust proxy (deployed behind a load balancer)
app.set('trust proxy', 1);

// Security
app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
if (!env.isProd) app.use(morgan('dev'));

// Health check (for hosting platforms)
app.get('/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime(), time: new Date().toISOString() }));

// API routes

app.use('/api/services', serviceRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/newsletter', newsletterRoutes);

// Expose PayPal client id to the frontend
app.get('/api/config', (_req, res) => res.json({
  paypalClientId: env.paypal.clientId,
  paypalEnabled: env.paypal.enabled,
  currency: env.paypal.currency,
}));

// Errors
app.use(notFound);
app.use(errorHandler);

async function start() {
  if (require.main === module) {
    try {
      await connectDatabase();
    } catch (err: any) {
      logger.error('Database connection failed', { error: err.message });
    }

    // Warn about unconfigured integrations
    [
      ['SMTP (email)', env.smtp.enabled],
      ['Twilio (SMS)', env.twilio.enabled],
      ['PayPal', env.paypal.enabled],
      ['OpenAI (LLM)', env.openai.enabled],
    ].forEach(([name, ok]) => { if (!ok) logger.warn(`${name} not configured — preview/dev mode.`); });

    app.listen(env.port, () => {
      logger.info(`${env.appName} API running`, { env: env.nodeEnv, port: env.port });
    });
  }
}

start();

export default app;
