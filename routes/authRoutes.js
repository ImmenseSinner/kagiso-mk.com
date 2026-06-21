/**
 * Authentication routes.
 *
 * Registration flow (with OTP):
 *   1. POST /register           → create user (unverified), issue & send OTP
 *   2. GET  /verify-otp         → enter OTP page
 *   3. POST /verify-otp         → verify OTP → set is_verified, log in
 *   4. POST /resend-otp         → resend code
 *
 * Login flow:
 *   - POST /login               → check credentials; if unverified, send OTP
 *     and redirect to verify page; else log in.
 *   - GET  /logout
 */
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../config/database');
const env = require('../config/env');
const { isValidEmail, normalisePhone } = require('../utils/helpers');
const otpService = require('../services/otpService');
const { redirectIfAuthed } = require('../middleware/auth');

// Throttle OTP/auth endpoints to deter abuse.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });
const otpLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 8, message: { error: 'Too many OTP requests. Please wait a few minutes.' } });

router.use(authLimiter);

// ── Register ────────────────────────────────────────────────
router.get('/register', redirectIfAuthed, (req, res) => {
  res.render('pages/register', { title: 'Create Account', formData: {} });
});

router.post('/register', async (req, res, next) => {
  try {
    const { full_name, email, phone, password, confirm } = req.body;
    const errors = [];
    if (!full_name || full_name.trim().length < 2) errors.push('Please enter your full name.');
    if (!isValidEmail(email)) errors.push('Please enter a valid email address.');
    if (!phone || phone.replace(/\D/g, '').length < 9) errors.push('Please enter a valid phone number.');
    if (!password || password.length < 8) errors.push('Password must be at least 8 characters.');
    if (password !== confirm) errors.push('Passwords do not match.');

    const normalizedEmail = String(email || '').toLowerCase().trim();

    if (errors.length === 0) {
      const [existing] = await db.query('SELECT id, is_verified FROM users WHERE email = ?', [normalizedEmail]);
      if (existing.length && existing[0].is_verified) {
        errors.push('An account with this email already exists. Please log in.');
      }
    }

    if (errors.length) {
      return res.render('pages/register', {
        title: 'Create Account',
        formData: req.body,
        errors,
      });
    }

    // Create or update the (unverified) user, then issue OTP.
    const hash = await bcrypt.hash(password, 10);
    await db.query(
      `INSERT INTO users (full_name, email, phone, password_hash, is_verified)
       VALUES (?, ?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE full_name=VALUES(full_name), phone=VALUES(phone), password_hash=VALUES(password_hash)`,
      [full_name.trim(), normalizedEmail, normalisePhone(phone), hash]
    );

    const [rows] = await db.query('SELECT id, full_name, email, phone FROM users WHERE email = ?', [normalizedEmail]);
    const user = rows[0];

    const result = await otpService.issueOtp({ user, email: normalizedEmail, name: user.full_name, phone: user.phone });

    const channels = env.twilio.enabled ? ' email and phone' : ' email';
    req.flash('success', `Account created! We sent a 6-digit verification code to your${channels}.`);
    req.session.pendingEmail = normalizedEmail;
    if (result.devCode) req.flash('info', `[DEV] Your verification code is: ${result.devCode}`);
    return res.redirect('/verify-otp');
  } catch (err) {
    next(err);
  }
});

// ── Verify OTP ──────────────────────────────────────────────
router.get('/verify-otp', redirectIfAuthed, (req, res) => {
  const email = req.session.pendingEmail;
  if (!email) return res.redirect('/register');
  res.render('pages/verify-otp', { title: 'Verify Your Email', email });
});

router.post('/verify-otp', otpLimiter, async (req, res, next) => {
  try {
    const email = req.session.pendingEmail;
    const { code } = req.body;
    if (!email) return res.redirect('/register');

    const [rows] = await db.query('SELECT id, full_name, email, phone, is_verified FROM users WHERE email = ?', [email.toLowerCase()]);
    if (!rows.length) {
      req.flash('error', 'Something went wrong. Please register again.');
      return res.redirect('/register');
    }
    const user = rows[0];

    const result = await otpService.verifyOtp({ user, email, code });
    if (!result.ok) {
      return res.render('pages/verify-otp', { title: 'Verify Your Email', email, error: result.reason });
    }

    // Verified → log in
    req.session.user = { id: user.id, name: user.full_name, email: user.email, role: 'customer' };
    delete req.session.pendingEmail;
    req.flash('success', 'Email verified! Welcome to ' + res.locals.appName + '.');
    const returnTo = req.session.returnTo || '/dashboard';
    delete req.session.returnTo;
    return res.redirect(returnTo);
  } catch (err) {
    next(err);
  }
});

router.post('/resend-otp', otpLimiter, async (req, res, next) => {
  try {
    const email = (req.body.email || req.session.pendingEmail || '').toLowerCase();
    if (!email) return res.redirect('/register');
    const [rows] = await db.query('SELECT id, full_name, email, phone FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.redirect('/register');
    const user = rows[0];
    const result = await otpService.issueOtp({ user, email, name: user.full_name, phone: user.phone });
    req.flash('success', 'A new verification code has been sent.');
    if (result.devCode) req.flash('info', `[DEV] Your verification code is: ${result.devCode}`);
    res.redirect('/verify-otp');
  } catch (err) {
    next(err);
  }
});

// ── Login ───────────────────────────────────────────────────
router.get('/login', redirectIfAuthed, (req, res) => {
  res.render('pages/login', { title: 'Log In', formData: {} });
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').toLowerCase().trim();
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [normalizedEmail]);

    if (!rows.length || !(await bcrypt.compare(password || '', rows[0].password_hash))) {
      return res.render('pages/login', {
        title: 'Log In',
        formData: { email },
        error: 'Incorrect email or password.',
      });
    }

    const user = rows[0];
    if (!user.is_verified) {
      // Re-issue OTP and ask them to verify.
      const result = await otpService.issueOtp({ user, email: user.email, name: user.full_name, phone: user.phone });
      req.session.pendingEmail = user.email;
      req.flash('success', 'Please verify your email to finish logging in. We sent you a code.');
      if (result.devCode) req.flash('info', `[DEV] Your verification code is: ${result.devCode}`);
      return res.redirect('/verify-otp');
    }

    req.session.user = { id: user.id, name: user.full_name, email: user.email, role: user.role };
    req.flash('success', 'Welcome back, ' + user.full_name + '!');
    const returnTo = req.session.returnTo || '/dashboard';
    delete req.session.returnTo;
    res.redirect(returnTo);
  } catch (err) {
    next(err);
  }
});

// ── Logout ──────────────────────────────────────────────────
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('kgs_sid');
    res.redirect('/');
  });
});
router.get('/logout', (req, res) => res.redirect('/'));

module.exports = router;
