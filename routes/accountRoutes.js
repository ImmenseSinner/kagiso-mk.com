/**
 * Account routes:
 *   - /dashboard        (login required) overview: orders, appointments, certificates
 *   - /track            (login required) order tracking with status timeline
 *   - /dashboard/order/:number  (login required) a single order's full detail
 *   - /verify/:code     (PUBLIC) certificate authenticity verification
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const env = require('../config/env');
const { requireAuth } = require('../middleware/auth');
const { formatMoney } = require('../utils/helpers');
const certificateService = require('../services/certificateService');
const emailService = require('../services/emailService');

// ── Dashboard ───────────────────────────────────────────────
router.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const uid = req.session.user.id;
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [uid]
    );
    const [appointments] = await db.query(
      'SELECT * FROM appointments WHERE user_id = ? ORDER BY created_at DESC', [uid]
    );
    const [certificates] = await db.query(
      'SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC', [uid]
    );
    res.render('pages/dashboard', {
      title: 'My Account',
      orders,
      appointments,
      certificates,
      formatMoney,
    });
  } catch (err) {
    next(err);
  }
});

// ── Order tracking (login required per spec) ────────────────
router.get('/track', requireAuth, async (req, res, next) => {
  try {
    const uid = req.session.user.id;
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [uid]
    );
    if (!orders.length) {
      return res.render('pages/track', { title: 'Track Your Order', orders: [], active: null, stages: [], formatMoney });
    }
    const activeNumber = req.query.order || orders[0].order_number;
    const active = orders.find((o) => o.order_number === activeNumber) || orders[0];
    const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [active.id]);
    res.render('pages/track', {
      title: 'Track Your Order',
      orders,
      active,
      items,
      stages: orderStages(active.status),
      formatMoney,
    });
  } catch (err) {
    next(err);
  }
});

// Single order detail
router.get('/dashboard/order/:number', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM orders WHERE order_number = ? AND user_id = ?',
      [req.params.number, req.session.user.id]
    );
    if (!rows.length) {
      req.flash('error', 'Order not found.');
      return res.redirect('/dashboard');
    }
    const order = rows[0];
    const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    const [certs] = await db.query('SELECT * FROM certificates WHERE order_id = ?', [order.id]);
    res.render('pages/order-detail', {
      title: `Order ${order.order_number}`,
      order,
      items,
      certificates: certs,
      stages: orderStages(order.status),
      formatMoney,
    });
  } catch (err) {
    next(err);
  }
});

// ── Public certificate verification (legitimacy check) ──────
router.get('/verify/:code', async (req, res, next) => {
  try {
    const cert = await certificateService.findByVerificationCode(req.params.code);
    if (!cert) {
      return res.render('pages/verify', { title: 'Verify Certificate', found: false });
    }
    res.render('pages/verify', {
      title: 'Verify Certificate',
      found: true,
      cert,
      formatMoney,
    });
  } catch (err) {
    next(err);
  }
});

// Re-download / re-email a certificate (owner only)
router.post('/dashboard/certificate/:id/resend', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT c.*, u.email, u.full_name FROM certificates c JOIN users u ON u.id = c.user_id WHERE c.id = ? AND c.user_id = ?',
      [req.params.id, req.session.user.id]
    );
    if (!rows.length) {
      req.flash('error', 'Certificate not found.');
      return res.redirect('/dashboard');
    }
    const cert = rows[0];
    const pdfBytes = await certificateService.buildCertificatePdf({
      studentName: cert.student_name,
      courseName: cert.course_name,
      certificateNumber: cert.certificate_number,
      verificationCode: cert.verification_code,
    });
    await emailService.sendCertificateEmail({ to: cert.email, name: cert.full_name, certificate: cert, pdfBytes });
    req.flash('success', 'Certificate re-sent to your email.');
    res.redirect('/dashboard');
  } catch (err) {
    next(err);
  }
});

/** Map an order status to a timeline of stages. */
function orderStages(status) {
  const flow = ['pending', 'paid', 'processing', 'completed'];
  const labels = {
    pending: { label: 'Order placed', desc: 'We received your order.' },
    paid: { label: 'Payment confirmed', desc: 'PayPal verified your payment.' },
    processing: { label: 'In progress', desc: 'We are working on your request.' },
    completed: { label: 'Completed', desc: 'Your order is ready / delivered.' },
  };
  let idx = flow.indexOf(status);
  if (status === 'cancelled' || status === 'refunded') idx = 1;
  return flow.map((key, i) => ({
    key,
    label: labels[key].label,
    desc: labels[key].desc,
    done: i <= idx && status !== 'cancelled' && status !== 'refunded',
    active: i === idx,
  }));
}

module.exports = router;
