# KG's Computer Services — Full-Stack Website

A complete, production-ready website for **KG's Computer Services** (Rustenburg, South Africa): browsing, registration with **OTP email/SMS verification**, **PayPal** payments with **proof-of-purchase** by email & SMS, **verifiable certificates** for courses, an **AI + human enquiry chat**, **appointments** with a unique 10-digit code, and **order tracking**.

> Built with **Node.js + Express + EJS** on the backend, **MySQL** for storage, and responsive HTML/CSS/JS on the frontend. No build step required.

---

## ✨ Features

| Requirement | How it's implemented |
|---|---|
| **Register & login with OTP** | Registration creates the account, then issues a 6-digit OTP sent by **email** (and **SMS** if Twilio is configured). The account is activated only after the OTP is verified. |
| **MySQL database** | All data lives in MySQL (`mysql2` pool, schema in `database/schema.sql`). |
| **Payment page** | `/checkout` renders the order + a PayPal Smart Button. |
| **PayPal payment gateway** | Server-side **PayPal Orders v2 API** (`createOrder` / `captureOrder`). |
| **Proof of purchase via email** | A styled receipt is emailed on successful payment. |
| **Proof of purchase via SMS** | A confirmation SMS is sent to the customer's cell phone (Twilio). |
| **API to check legitimacy** | Every payment is **verified via the PayPal API** (`captureOrder` + `inspectCapture`: status `COMPLETED` and amount match) before the order is marked paid. |
| **Certificate emailed to students** | Course purchases auto-issue a **PDF certificate** (with QR verification code), emailed to the student. |
| **Enquiry page — live AI / human** | `/enquiry` chat with a knowledge-based AI assistant (or OpenAI LLM if configured) + one-click **escalation to a human** (WhatsApp/call/email + support ticket). |
| **Register/login only when needed** | Browsing, prices, appointments & enquiry are **open**. Login is required **only** at checkout and for order tracking. |
| **Appointment page + 10-digit code** | `/appointment` generates a **unique 10-digit booking code** (DB-collision-checked), emailed & SMS'd. |
| **Ready to host** | Dockerfile, docker-compose, Render blueprint, Procfile, health check, env-driven config. |

---

## 🧱 Tech Stack

- **Backend:** Node.js 18+, Express 4, EJS templates
- **Database:** MySQL 8 (via `mysql2`), sessions stored in MySQL (`express-mysql-session`)
- **Payments:** PayPal Orders v2 REST API (native `fetch`)
- **Email:** Nodemailer (SMTP — Gmail/Mailgun/SendGrid/Brevo)
- **SMS:** Twilio
- **PDF certificates:** `pdf-lib` + `qrcode`
- **Security:** `helmet`, `bcryptjs`, `express-rate-limit`, httpOnly secure cookies

---

## 🚀 Quick start (local)

### Option A — Docker (easiest, full stack)

```bash
docker compose up --build
# → http://localhost:3000
```

### Option B — Native Node + your own MySQL

```bash
# 1. Install deps
npm install

# 2. Copy env template and fill in DB + secrets
cp .env.example .env
#   (edit DB_* and SESSION_SECRET at minimum)

# 3. Create the database tables + seed the catalogue
npm run setup        # = migrate + seed

# 4. Run
npm start            # → http://localhost:3000
#    dev mode (auto-reload): npm run dev
```

**Default admin** (created by the seeder): `admin@kgs.co.za` / `admin12345` — change it in production.

---

## 🔑 Environment variables

Copy `.env.example` → `.env`. **Required:** `DB_HOST`, `DB_NAME`, `DB_USER`, `SESSION_SECRET`.

| Variable | Purpose |
|---|---|
| `PORT`, `BASE_URL`, `APP_NAME`, `PAYPAL_CURRENCY` | App basics (currency default `ZAR`) |
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` `DB_SSL` | MySQL connection |
| `SESSION_SECRET` | Long random string for signing session cookies |
| `SMTP_HOST` `SMTP_PORT` `SMTP_SECURE` `SMTP_USER` `SMTP_PASS` `MAIL_FROM` | Email (OTP, receipts, certificates) |
| `TWILIO_ACCOUNT_SID` `TWILIO_AUTH_TOKEN` `TWILIO_PHONE_NUMBER` | SMS (proof of purchase, OTP, appointments) |
| `PAYPAL_MODE` `PAYPAL_CLIENT_ID` `PAYPAL_CLIENT_SECRET` | PayPal (`sandbox` or `live`) |
| `OPENAI_API_KEY` `OPENAI_MODEL` | Optional: turns the enquiry assistant into a real LLM |
| `BUSINESS_WHATSAPP` `BUSINESS_PHONE` `BUSINESS_EMAIL` | Human-handoff contact details |

> **Graceful degradation:** if SMTP, Twilio, PayPal or OpenAI are not configured, the app still runs — those features fall back to a **preview/dev mode** (e.g. emails/SMS are logged to the console, checkout runs a preview order). Add real keys to go live.

---

## 🔌 Configuring the integrations

### PayPal
1. Create an app at <https://developer.paypal.com/dashboard/applications> → get **Client ID** + **Secret**.
2. Set `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_MODE` (`sandbox` for testing, `live` for production).
3. The same **Client ID** is injected into the checkout page to render the PayPal button. On approval, the server **captures and verifies** the payment via the API.

### Email (proof of purchase, OTP, certificates)
Use any SMTP provider. For Gmail, enable 2FA and create an **App Password**:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=your_app_password
MAIL_FROM="KG's Computer Services <you@gmail.com>"
```

### SMS (Twilio)
Buy a number at <https://www.twilio.com> and set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`. Phone numbers are normalised to international format (SA `0…` → `27…`).

### AI assistant
Leave `OPENAI_API_KEY` empty to use the built-in knowledge-based assistant (answers from the live service catalogue + business facts). Set it to route questions to a real LLM (GPT-4o-mini by default).

---

## 🗄️ Database

- **Schema:** `database/schema.sql` (idempotent `CREATE TABLE IF NOT EXISTS`).
- **Migrate:** `npm run migrate` — creates the DB + all tables/indexes/views.
- **Seed:** `npm run seed` — loads the 23 real services + an admin account.

Tables: `services`, `users`, `orders`, `order_items`, `certificates`, `appointments`, `enquiries`, `enquiry_messages`.

---

## 📁 Project structure

```
kgs-computer-services/
├── server.js                # Express app entry point
├── config/                  # env + MySQL pool
├── database/                # schema.sql, migrate.js, seed.js
├── middleware/              # auth guards, error handler
├── routes/                  # main, auth, payment, appointment, enquiry, account
├── services/                # email, sms, otp, paypal, certificate, aiAssistant
├── utils/                   # helpers, logger
├── views/                   # EJS pages + partials
├── public/                  # css, js (paypal.js, chat.js, main.js)
├── test/                    # integration test harness
├── Dockerfile · docker-compose.yml · render.yaml · Procfile
└── .env.example
```

---

## 🌐 Deployment

The app is stateless-friendly and reads everything from environment variables.

### Render (recommended, has managed MySQL)
1. Push this repo to GitHub.
2. Render → **New → Blueprint** → point at the repo (uses `render.yaml`).
3. Fill in the `sync:false` secrets (PayPal, SMTP, Twilio) in the dashboard.
4. After first deploy, set `BASE_URL` to your Render URL.

### Heroku
```bash
heroku create kgs-computer-services
heroku addons:create jawsdb:kitefin           # MySQL
heroku config:set SESSION_SECRET=$(openssl rand -hex 32)
# set DB_* from jawsdb, plus PayPal/SMTP/Twilio
git push heroku main
heroku run npm run setup
```

### Railway / Fly.io / VPS
Provide a MySQL instance, set the env vars, then `npm run setup && npm start`. The `Dockerfile` works on any container host. A `/health` endpoint is available for load balancers.

---

## 🧪 Testing

```bash
npm test     # runs the integration harness (boots app, exercises all flows)
```
Covers: public pages, register→OTP→login, AI chat + human handoff, appointment 10-digit code, cart→checkout→capture→receipt→certificate→verification, order tracking, PDF generation.

---

## 🔒 Security notes

- Passwords hashed with `bcryptjs`; OTPs stored as one-way hashes, short-lived (10 min).
- Rate limiting on auth/OTP/chat/appointment endpoints.
- Secure, httpOnly, same-site session cookies behind HTTPS in production.
- PayPal payments verified server-side before fulfilment.
- Certificates carry a unique verification code + QR link to a public `/verify` page.

---

© KG's Computer Services · Payments secured by PayPal.
