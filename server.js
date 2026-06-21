/**
 * KG's Computer Services — application entry point.
 * Wires up Express, security middleware, sessions, routes, and error handling.
 */
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const session = require('express-session');
const flash = require('connect-flash');
const MySQLStore = require('express-mysql-session')(session);

const env = require('./config/env');
const db = require('./config/database');
const log = require('./utils/logger');
const { attachUser } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Routes
const mainRoutes = require('./routes/mainRoutes');
const authRoutes = require('./routes/authRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const enquiryRoutes = require('./routes/enquiryRoutes');
const accountRoutes = require('./routes/accountRoutes');

const app = express();

// Trust proxy (important when hosted behind Render/Heroku/Cloudflare/etc.)
app.set('trust proxy', 1);

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Security headers (relaxed enough for PayPal SDK + inline scripts/styles)
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        // PayPal JS SDK + its iframes/popup require these.
        "script-src": ["'self'", "'unsafe-inline'", "https://www.paypal.com", "https://www.paypalobjects.com"],
        "frame-src": ["'self'", "https://www.paypal.com"],
        "img-src": ["'self'", "data:", "https:"],
        "connect-src": ["'self'", "https://api-m.sandbox.paypal.com", "https://api-m.paypal.com"],
        "style-src": ["'self'", "'unsafe-inline'"],
      },
    },
  })
);

if (!env.isProd) app.use(morgan('dev'));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Sessions (stored in MySQL so they survive restarts / multiple workers)
const sessionStore = new MySQLStore(
  {
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    ssl: env.db.ssl ? { rejectUnauthorized: true } : undefined,
    clearExpired: true,
    checkExpirationInterval: 15 * 60 * 1000,
    expiration: 24 * 60 * 60 * 1000,
    createDatabaseTable: true,
  },
  db.getPool()
);

app.use(
  session({
    key: 'kgs_sid',
    secret: env.session.secret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: env.isProd, // requires HTTPS in production
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

// Flash messages (must be after session)
app.use(flash());

// Make flash messages + config available to all views
app.use((req, res, next) => {
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.info = req.flash('info');
  next();
});
app.use(attachUser);

// Routes (mounted at root; each router owns distinct paths)
app.use('/', mainRoutes);
app.use('/', authRoutes);
app.use('/', paymentRoutes);
app.use('/appointment', appointmentRoutes);
app.use('/enquiry', enquiryRoutes);
app.use('/', accountRoutes);

// Errors
app.use(notFound);
app.use(errorHandler);

// Bootstrapping helper: warn about un-configured integrations
function warnIntegrations() {
  const checks = [
    ['SMTP (email)', env.smtp.enabled],
    ['Twilio (SMS)', env.twilio.enabled],
    ['PayPal', env.paypal.enabled],
    ['OpenAI (LLM assistant)', env.openai.enabled],
  ];
  for (const [name, ok] of checks) {
    if (!ok) log.warn(`${name} not configured — feature will run in preview/dev mode.`);
  }
}

// Start
async function start() {
  if (require.main === module) {
    try {
      await db.testConnection();
      log.info('Database connected', { db: env.db.database });
    } catch (err) {
      log.error('Database connection failed', { error: err.message });
      log.error('Run `npm run migrate` and check your DB_* env vars.');
    }
    warnIntegrations();
    app.listen(env.port, () => {
      log.info(`${env.appName} running`, {
        env: env.nodeEnv,
        port: env.port,
        url: env.baseUrl,
      });
    });
  }
}

start();

module.exports = app;
