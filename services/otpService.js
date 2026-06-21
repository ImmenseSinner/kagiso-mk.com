/**
 * OTP service.
 *
 * Generates a 6-digit code, stores it (hashed) against the user with an
 * expiry, and delivers it via email (and SMS if Twilio is configured).
 * Verifies codes and clears them on success/failure to prevent replay.
 *
 * For unverified registrations we also support a lightweight in-memory store
 * keyed by email, so an OTP can be issued before the user row is committed.
 */
const crypto = require('crypto');
const db = require('../config/database');
const { generateOtp } = require('../utils/helpers');
const emailService = require('./emailService');
const smsService = require('./smsService');

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const pending = new Map(); // email -> { code, hash, expiresAt, attempts }

function hash(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

/**
 * Issue + deliver an OTP.
 * If `user` is provided (existing row), persist to DB; otherwise keep in memory.
 */
async function issueOtp({ user = null, email, name, phone } = {}) {
  const code = generateOtp(6);
  const record = { code, hash: hash(code), expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 };

  if (user && user.id) {
    await db.query(
      'UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?',
      [hash(code), new Date(record.expiresAt), user.id]
    );
    // Note: we do not store the plaintext anywhere persistent.
  } else {
    pending.set(email.toLowerCase(), record);
  }

  // Deliver
  await emailService.sendOtpEmail({ to: email, name, code });
  if (phone) await smsService.sendOtpSms({ phone, code });

  return { delivered: true, devCode: process.env.NODE_ENV !== 'production' ? code : undefined };
}

/**
 * Verify an OTP.
 * Works against the in-memory store (pre-registration) or the DB (post-login).
 */
async function verifyOtp({ user = null, email, code }) {
  const provided = hash(String(code));

  // In-memory (registration flow)
  if (!user) {
    const rec = pending.get(String(email).toLowerCase());
    if (!rec) return { ok: false, reason: 'No code was issued. Please request a new one.' };
    if (Date.now() > rec.expiresAt) {
      pending.delete(String(email).toLowerCase());
      return { ok: false, reason: 'Your code has expired. Please request a new one.' };
    }
    if (rec.attempts >= 5) {
      pending.delete(String(email).toLowerCase());
      return { ok: false, reason: 'Too many attempts. Please request a new code.' };
    }
    if (rec.hash !== provided) {
      rec.attempts += 1;
      return { ok: false, reason: 'Incorrect code. Please try again.' };
    }
    pending.delete(String(email).toLowerCase());
    return { ok: true };
  }

  // Database (existing user)
  const [rows] = await db.query(
    'SELECT otp_code, otp_expires_at FROM users WHERE id = ?',
    [user.id]
  );
  if (!rows.length || !rows[0].otp_code) {
    return { ok: false, reason: 'No code was issued. Please request a new one.' };
  }
  const row = rows[0];
  if (row.otp_expires_at && new Date(row.otp_expires_at) < new Date()) {
    await db.query('UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE id = ?', [user.id]);
    return { ok: false, reason: 'Your code has expired. Please request a new one.' };
  }
  if (row.otp_code !== provided) {
    return { ok: false, reason: 'Incorrect code. Please try again.' };
  }
  await db.query(
    'UPDATE users SET otp_code = NULL, otp_expires_at = NULL, is_verified = 1 WHERE id = ?',
    [user.id]
  );
  return { ok: true };
}

/** Clear any pending OTP for an email (e.g. on successful registration). */
function clearPending(email) {
  pending.delete(String(email).toLowerCase());
}

module.exports = { issueOtp, verifyOtp, clearPending, OTP_TTL_MS };
