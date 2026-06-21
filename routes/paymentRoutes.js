/**
 * Cart + payment routes.
 *
 * Flow:
 *   1. Add services to a session cart.
 *   2. /checkout (login required) shows the cart + PayPal button.
 *   3. POST /api/payment/create-order  → create DB order (pending) + PayPal order.
 *   4. PayPal SDK handles approval in the popup.
 *   5. POST /api/payment/capture       → capture funds, VERIFY via PayPal API,
 *      mark order paid, email + SMS proof of purchase, issue certificates
 *      for any courses in the order, then redirect to /payment/success.
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const env = require('../config/env');
const { requireAuth } = require('../middleware/auth');
const paypalService = require('../services/paypalService');
const emailService = require('../services/emailService');
const smsService = require('../services/smsService');
const certificateService = require('../services/certificateService');
const { formatMoney, generateOrderNumber } = require('../utils/helpers');
const log = require('../utils/logger');

// ── Session cart helpers ─────────────────────────────────────
function getCart(req) {
  if (!req.session.cart) req.session.cart = [];
  return req.session.cart;
}

function cartTotal(cart) {
  return cart.reduce((sum, i) => sum + Number(i.price) * Number(i.qty), 0);
}

// Add to cart
router.post('/cart/add', async (req, res, next) => {
  try {
    const serviceId = parseInt(req.body.serviceId, 10);
    const qty = Math.max(1, parseInt(req.body.qty, 10) || 1);
    const [rows] = await db.query('SELECT * FROM services WHERE id = ? AND active = 1', [serviceId]);
    if (!rows.length) {
      req.flash('error', 'Service not found.');
      return res.redirect('/services');
    }
    const s = rows[0];
    const cart = getCart(req);
    const existing = cart.find((i) => i.serviceId === s.id);
    if (existing) existing.qty += qty;
    else cart.push({ serviceId: s.id, name: s.name, price: Number(s.price), unit: s.unit, is_course: !!s.is_course, qty });
    req.flash('success', `Added "${s.name}" to your order.`);
    const back = req.get('Referer') || '/services';
    res.redirect(back);
  } catch (err) {
    next(err);
  }
});

// Update quantity
router.post('/cart/update', (req, res) => {
  const serviceId = parseInt(req.body.serviceId, 10);
  const qty = Math.max(1, parseInt(req.body.qty, 10) || 1);
  const cart = getCart(req);
  const item = cart.find((i) => i.serviceId === serviceId);
  if (item) item.qty = qty;
  res.redirect('/cart');
});

// Remove
router.post('/cart/remove', (req, res) => {
  const serviceId = parseInt(req.body.serviceId, 10);
  req.session.cart = getCart(req).filter((i) => i.serviceId !== serviceId);
  res.redirect('/cart');
});

// View cart
router.get('/cart', (req, res) => {
  const cart = getCart(req);
  res.render('pages/cart', { title: 'Your Order', cart, total: cartTotal(cart), formatMoney });
});

// ── Checkout (login required only here, per spec) ───────────
router.get('/checkout', requireAuth, (req, res, next) => {
  const cart = getCart(req);
  if (!cart.length) {
    req.flash('error', 'Your order is empty. Add a service first.');
    return res.redirect('/services');
  }
  res.render('pages/checkout', {
    title: 'Checkout',
    cart,
    total: cartTotal(cart),
    formatMoney,
    paypalClientId: env.paypal.clientId,
    paypalEnabled: env.paypal.enabled,
    currency: env.paypal.currency,
  });
});

// ── Create PayPal order (server-side) ───────────────────────
router.post('/api/payment/create-order', requireAuth, async (req, res, next) => {
  try {
    const cart = getCart(req);
    if (!cart.length) return res.status(400).json({ error: 'Cart is empty' });

    const total = cartTotal(cart);
    const user = req.session.user;

    // Persist a pending order.
    const orderNumber = generateOrderNumber();
    const [result] = await db.query(
      `INSERT INTO orders (order_number, user_id, status, subtotal, total, currency, customer_name, customer_email, customer_phone)
       VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?)`,
      [orderNumber, user.id, total, total, env.paypal.currency, user.name, user.email, '']
    );
    const orderId = result.insertId;

    for (const item of cart) {
      await db.query(
        `INSERT INTO order_items (order_id, service_id, name, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, item.serviceId, item.name, item.price, item.qty, item.price * item.qty]
      );
    }

    if (!env.paypal.enabled) {
      // Dev/preview mode: return a fake order id so the flow can be tested.
      log.warn('PayPal not configured — returning preview order id.');
      req.session.previewOrderId = orderId;
      return res.json({ id: `PREVIEW-${orderNumber}`, dbOrderId: orderId, preview: true });
    }

    const items = cart.map((i) => ({ name: i.name, unit_amount: i.price, quantity: i.qty }));
    const paypalOrder = await paypalService.createOrder(items, { value: total });

    // Stash mapping so capture can find our DB order.
    await db.query('UPDATE orders SET paypal_order_id = ? WHERE id = ?', [paypalOrder.id, orderId]);
    req.session.lastDbOrderId = orderId;

    res.json({ id: paypalOrder.id, dbOrderId: orderId });
  } catch (err) {
    log.error('create-order failed', { error: err.message });
    res.status(500).json({ error: err.message });
  }
});

// ── Capture + verify payment (legitimacy check) ─────────────
router.post('/api/payment/capture', requireAuth, async (req, res, next) => {
  try {
    const { orderId: paypalOrderId, dbOrderId } = req.body;
    const orderId = parseInt(dbOrderId || req.session.lastDbOrderId, 10);
    if (!orderId) return res.status(400).json({ error: 'Missing order reference.' });

    const [orders] = await db.query('SELECT * FROM orders WHERE id = ? AND user_id = ?', [orderId, req.session.user.id]);
    if (!orders.length) return res.status(404).json({ error: 'Order not found.' });
    const order = orders[0];

    // Preview mode (no PayPal configured): mark as paid for demo purposes.
    if (!env.paypal.enabled || String(paypalOrderId).startsWith('PREVIEW-')) {
      await markPaid(order, { captureId: 'PREVIEW', verified: false, preview: true });
      req.session.cart = [];
      return res.json({ success: true, preview: true, redirectUrl: `/payment/success?order=${order.order_number}` });
    }

    // 1) Capture the authorised payment via PayPal API.
    const capture = await paypalService.captureOrder(paypalOrderId);

    // 2) Verify legitimacy (status COMPLETED + amount matches).
    const inspection = paypalService.inspectCapture(capture, order.total);
    if (!inspection.verified) {
      await db.query('UPDATE orders SET status = "cancelled", notes = ? WHERE id = ?', [
        `Verification failed: ${inspection.reason}`, order.id]);
      log.error('Payment verification failed', { order: order.order_number, reason: inspection.reason });
      return res.status(402).json({ error: 'Payment could not be verified. Please contact support.' });
    }

    // 3) Mark paid + deliver proof of purchase + certificates.
    await markPaid(order, { captureId: inspection.captureId, verified: true });

    req.session.cart = [];
    res.json({ success: true, redirectUrl: `/payment/success?order=${order.order_number}` });
  } catch (err) {
    log.error('capture failed', { error: err.message });
    res.status(500).json({ error: err.message });
  }
});

/**
 * Mark an order paid, set verified flag, then send proof of purchase
 * (email + SMS) and issue certificates for any course items.
 */
async function markPaid(order, { captureId, verified, preview = false }) {
  const conn = db.getPool ? null : null;
  await db.query(
    `UPDATE orders
       SET status = 'paid',
           paypal_capture_id = ?,
           paypal_verified = ?,
           paid_at = NOW()
     WHERE id = ?`,
    [captureId, verified ? 1 : 0, order.id]
  );

  // Reload with items + user details.
  const [rows] = await db.query(
    `SELECT o.*, u.full_name, u.email, u.phone
       FROM orders o JOIN users u ON u.id = o.user_id
      WHERE o.id = ?`,
    [order.id]
  );
  const full = rows[0];
  const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
  const itemsText = items.map((i) => ({ name: i.name, quantity: i.quantity, lineTotalText: formatMoney(i.line_total) }));

  const trackingUrl = `${env.baseUrl}/track?order=${order.order_number}`;

  // Proof of purchase — email
  const mail = await emailService.sendReceiptEmail({
    to: full.email,
    name: full.full_name,
    order: { ...order, totalText: formatMoney(order.total) },
    items: itemsText,
    verificationUrl: trackingUrl,
  });
  if (mail.success) await db.query('UPDATE orders SET proof_emailed = 1 WHERE id = ?', [order.id]);

  // Proof of purchase — SMS to cell phone
  if (full.phone) {
    const sms = await smsService.sendProofOfPurchaseSms({
      phone: full.phone,
      orderNumber: order.order_number,
      total: formatMoney(order.total),
    });
    if (sms.success) await db.query('UPDATE orders SET proof_sms_sent = 1 WHERE id = ?', [order.id]);
  }

  // Issue + email certificates for courses
  try {
    const certs = await certificateService.issueCertificatesForOrder({ ...order, customer_name: full.full_name, user_id: order.user_id });
    for (const cert of certs) {
      const pdfBytes = await certificateService.buildCertificatePdf({
        studentName: cert.student_name,
        courseName: cert.course_name,
        certificateNumber: cert.certificate_number,
        verificationCode: cert.verification_code,
      });
      await emailService.sendCertificateEmail({ to: full.email, name: full.full_name, certificate: cert, pdfBytes });
    }
    if (certs.length) log.info('Certificates issued', { count: certs.length, order: order.order_number });
  } catch (err) {
    log.error('Certificate issuance failed', { order: order.order_number, error: err.message });
  }

  log.info('Order marked paid', { order: order.order_number, verified, preview });
}

// ── Success page ────────────────────────────────────────────
router.get('/payment/success', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT o.*, (SELECT COUNT(*) FROM certificates WHERE order_id = o.id) AS cert_count
         FROM orders o WHERE o.order_number = ? AND o.user_id = ?`,
      [req.query.order, req.session.user.id]
    );
    if (!rows.length) return res.redirect('/dashboard');
    const order = rows[0];
    const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    res.render('pages/payment-success', { title: 'Payment Successful', order, items, formatMoney });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
