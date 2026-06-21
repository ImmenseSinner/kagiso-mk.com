/**
 * Public routes: home, services, prices, about, contact, health.
 * Browsing is fully open — no login required (per spec).
 */
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { formatMoney } = require('../utils/helpers');

// Attach services to res.locals for the nav/footer.
async function loadServices(req, res, next) {
  try {
    const [rows] = await db.query('SELECT id, slug, name, category, price, unit, is_course FROM services WHERE active = 1 ORDER BY category, display_order');
    res.locals.allServices = rows;
    next();
  } catch {
    res.locals.allServices = [];
    next();
  }
}

router.use(loadServices);

// Home
router.get('/', async (req, res, next) => {
  try {
    const [featured] = await db.query(
      `SELECT * FROM services
        WHERE active = 1 AND (display_order <= 6 OR is_course = 1)
        ORDER BY is_course ASC, display_order
        LIMIT 7`
    );
    const [cats] = await db.query(
      'SELECT category FROM services WHERE active = 1 GROUP BY category ORDER BY MIN(display_order)'
    );
    res.render('pages/home', {
      title: 'Home',
      featured,
      categories: cats.map((c) => c.category),
      formatMoney,
    });
  } catch (err) {
    next(err);
  }
});

// Services
router.get('/services', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM services WHERE active = 1 ORDER BY category, display_order');
    const grouped = {};
    for (const s of rows) (grouped[s.category] ||= []).push(s);
    res.render('pages/services', { title: 'Our Services', grouped, formatMoney });
  } catch (err) {
    next(err);
  }
});

// Price list
router.get('/prices', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM services WHERE active = 1 ORDER BY category, display_order');
    const grouped = {};
    for (const s of rows) (grouped[s.category] ||= []).push(s);
    res.render('pages/prices', { title: 'Price List', grouped, formatMoney });
  } catch (err) {
    next(err);
  }
});

// About
router.get('/about', (req, res) => {
  res.render('pages/about', { title: 'About Us' });
});

// Contact
router.get('/contact', (req, res) => {
  res.render('pages/contact', { title: 'Contact Us' });
});

// Health check (for hosting platforms)
router.get('/health', async (req, res) => {
  try {
    await db.testConnection();
    res.json({ status: 'ok', uptime: process.uptime(), time: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'degraded', error: err.message });
  }
});

module.exports = router;
