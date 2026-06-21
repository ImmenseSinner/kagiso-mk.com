/**
 * Small shared helpers used across the app.
 */
const crypto = require('crypto');
const env = require('../config/env');

/** Format a number as a ZAR currency string, e.g. 320 -> "R 320.00" */
function formatMoney(amount, currency = env.paypal.currency) {
  const value = Number(amount || 0);
  if (currency === 'ZAR') return `R ${value.toFixed(2)}`;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
}

/** Generate a random numeric OTP of given length (default 6). */
function generateOtp(length = 6) {
  const max = Math.pow(10, length);
  const n = crypto.randomInt(0, max);
  return String(n).padStart(length, '0');
}

/** Generate a random alphanumeric string. */
function randomToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

/** Generate a human-readable order number, e.g. KGS-20260619-AB12 */
function generateOrderNumber() {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `KGS-${ymd}-${suffix}`;
}

/** Generate a ticket number, e.g. ENQ-AB12CD */
function generateTicketNumber() {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ENQ-${suffix}`;
}

/**
 * Generate a UNIQUE 10-digit numeric appointment booking code.
 * Checks the DB for collisions and retries if needed.
 */
async function generateUniqueBookingCode(queryFn) {
  const maxAttempts = 20;
  for (let i = 0; i < maxAttempts; i++) {
    // First digit 1-9 to keep it 10 digits, rest 0-9
    const first = crypto.randomInt(1, 10);
    let rest = '';
    for (let j = 0; j < 9; j++) rest += crypto.randomInt(0, 10);
    const code = `${first}${rest}`;
    const [rows] = await queryFn(
      'SELECT id FROM appointments WHERE booking_code = ?',
      [code]
    );
    if (rows.length === 0) return code;
  }
  throw new Error('Could not generate a unique booking code after several attempts.');
}

/** Normalise a South African phone number to international format (no +). */
function normalisePhone(input) {
  if (!input) return '';
  let p = String(input).replace(/[^\d+]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('00')) p = p.slice(2);
  // SA local number starting with 0 -> 27
  if (p.startsWith('0')) p = '27' + p.slice(1);
  return p;
}

/** Build a WhatsApp click-to-chat link for a given number + message. */
function whatsappLink(phone, message = '') {
  const p = normalisePhone(phone);
  const m = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${p}${m}`;
}

/** Validate an email address loosely. */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

/** Truncate text. */
function truncate(str, len = 120) {
  const s = String(str || '');
  return s.length > len ? s.slice(0, len - 1) + '…' : s;
}

/** Pretty-print an international phone, e.g. 27671156426 -> +27 67 115 6426. */
function formatPhone(phone) {
  const p = normalisePhone(phone);
  const m = p.match(/^(\d{2})(\d{2})(\d{3})(\d{4})$/);
  return m ? `+${m[1]} ${m[2]} ${m[3]} ${m[4]}` : (p ? `+${p}` : '');
}

module.exports = {
  formatMoney,
  generateOtp,
  randomToken,
  generateOrderNumber,
  generateTicketNumber,
  generateUniqueBookingCode,
  normalisePhone,
  whatsappLink,
  isValidEmail,
  truncate,
  formatPhone,
};
