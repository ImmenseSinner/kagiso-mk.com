/**
 * Appointment routes — open to everyone (login only needed for purchase &
 * order tracking, per spec). Generates a unique 10-digit booking code and
 * confirms via email + SMS.
 */
const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const db = require('../config/database');
const { generateUniqueBookingCode, isValidEmail, normalisePhone } = require('../utils/helpers');
const emailService = require('../services/emailService');
const smsService = require('../services/smsService');
const log = require('../utils/logger');

const apptLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, message: { error: 'Too many appointment requests. Please try again later.' } });

router.get('/', async (req, res, next) => {
  try {
    const [services] = await db.query('SELECT id, name, category FROM services WHERE active = 1 ORDER BY category, display_order');
    res.render('pages/appointment', {
      title: 'Book an Appointment',
      services,
      formData: {},
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', apptLimiter, async (req, res, next) => {
  try {
    const { full_name, email, phone, service_id, preferred_date, preferred_time, location, notes } = req.body;

    const errors = [];
    if (!full_name || full_name.trim().length < 2) errors.push('Please enter your full name.');
    if (!isValidEmail(email)) errors.push('Please enter a valid email address.');
    if (!phone || phone.replace(/\D/g, '').length < 9) errors.push('Please enter a valid phone number.');
    if (!preferred_date) errors.push('Please choose a preferred date.');
    if (!preferred_time) errors.push('Please choose a preferred time.');

    const today = new Date().toISOString().slice(0, 10);
    if (preferred_date && preferred_date < today) errors.push('Please choose a date in the future.');

    if (errors.length) {
      const [services] = await db.query('SELECT id, name, category FROM services WHERE active = 1 ORDER BY category, display_order');
      return res.render('pages/appointment', { title: 'Book an Appointment', services, formData: req.body, errors });
    }

    // Resolve service name
    let serviceName = 'General enquiry';
    if (service_id) {
      const [s] = await db.query('SELECT name FROM services WHERE id = ?', [service_id]);
      if (s.length) serviceName = s[0].name;
    }

    const code = await generateUniqueBookingCode(db.query);
    const userId = req.session.user ? req.session.user.id : null;

    await db.query(
      `INSERT INTO appointments
        (booking_code, user_id, full_name, email, phone, service_id, service_name,
         preferred_date, preferred_time, location, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested')`,
      [code, userId, full_name.trim(), email.toLowerCase().trim(), normalisePhone(phone), service_id || null, serviceName,
       preferred_date, preferred_time, location || 'On-site or Online', notes || null]
    );

    // Send confirmations
    const appt = { booking_code: code, service_name: serviceName, preferred_date, preferred_time, location: location || 'On-site or Online' };
    try {
      await emailService.sendAppointmentEmail({ to: email, name: full_name, appointment: appt });
    } catch (e) { log.error('Appointment email failed', { error: e.message }); }
    try {
      await smsService.sendAppointmentSms({ phone, code, date: preferred_date, time: preferred_time });
    } catch (e) { log.error('Appointment SMS failed', { error: e.message }); }

    res.redirect(`/appointment/confirmation?code=${code}`);
  } catch (err) {
    next(err);
  }
});

router.get('/confirmation', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM appointments WHERE booking_code = ?', [req.query.code]);
    if (!rows.length) {
      req.flash('error', 'Appointment not found.');
      return res.redirect('/appointment');
    }
    res.render('pages/appointment-confirmation', { title: 'Appointment Booked', appt: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
