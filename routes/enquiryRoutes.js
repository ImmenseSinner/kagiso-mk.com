/**
 * Enquiry routes — live AI assistant chat + human-handoff.
 *
 * The AI assistant (services/aiAssistant.js) answers using the business
 * knowledge base (or an LLM if OPENAI_API_KEY is set). When a question needs
 * a person, the customer can escalate to a human helper, which creates a
 * support ticket with their contact details.
 */
const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const db = require('../config/database');
const { generateTicketNumber, isValidEmail } = require('../utils/helpers');
const aiAssistant = require('../services/aiAssistant');
const emailService = require('../services/emailService');
const env = require('../config/env');
const log = require('../utils/logger');

const chatLimiter = rateLimit({ windowMs: 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });

router.get('/', (req, res) => {
  res.render('pages/enquiry', { title: 'Ask the Assistant' });
});

/**
 * Chat endpoint.
 * Body: { message, name?, email?, phone? }
 * Returns: { reply, escalate, ticketNumber, history }
 */
router.post('/api/enquiry/chat', chatLimiter, async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) return res.status(400).json({ error: 'Empty message' });

    // Ensure we have an enquiry record for this session.
    if (!req.session.enquiryId) {
      const ticket = generateTicketNumber();
      const userId = req.session.user ? req.session.user.id : null;
      const name = req.body.name || (req.session.user && req.session.user.name) || null;
      const email = req.body.email || (req.session.user && req.session.user.email) || null;
      const phone = req.body.phone || null;
      const [r] = await db.query(
        `INSERT INTO enquiries (ticket_number, user_id, full_name, email, phone, subject, status, channel)
         VALUES (?, ?, ?, ?, ?, ?, 'open', 'ai')`,
        [ticket, userId, name, email, phone, 'Live chat']
      );
      req.session.enquiryId = r.insertId;
      req.session.ticketNumber = ticket;
      // capture contact details for later
      if (name) req.session.enquiryName = name;
      if (email) req.session.enquiryEmail = email;
      if (phone) req.session.enquiryPhone = phone;
    }

    const enquiryId = req.session.enquiryId;

    // Persist the customer's message.
    await db.query(
      'INSERT INTO enquiry_messages (enquiry_id, sender, message) VALUES (?, "customer", ?)',
      [enquiryId, message.trim()]
    );

    // Get the assistant's reply.
    const { reply, escalate } = await aiAssistant.respond(message.trim());

    await db.query(
      'INSERT INTO enquiry_messages (enquiry_id, sender, message) VALUES (?, "ai", ?)',
      [enquiryId, reply]
    );

    res.json({
      reply,
      escalate: !!escalate,
      ticketNumber: req.session.ticketNumber,
    });
  } catch (err) {
    log.error('chat error', { error: err.message });
    res.status(500).json({ error: 'The assistant is having trouble right now. Please try again.' });
  }
});

/**
 * Escalate to a human helper.
 * Body: { name, email, phone, message }
 * Creates / upgrades the enquiry to "awaiting_human", notifies the business.
 */
router.post('/api/enquiry/handoff', async (req, res, next) => {
  try {
    const { name, email, phone, message } = req.body;
    const errors = [];
    if (!name || name.trim().length < 2) errors.push('Please enter your name.');
    if (!isValidEmail(email)) errors.push('Please enter a valid email.');
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });

    // Upsert enquiry
    let enquiryId = req.session.enquiryId;
    const ticket = req.session.ticketNumber || generateTicketNumber();
    if (!enquiryId) {
      const userId = req.session.user ? req.session.user.id : null;
      const [r] = await db.query(
        `INSERT INTO enquiries (ticket_number, user_id, full_name, email, phone, subject, status, channel)
         VALUES (?, ?, ?, ?, ?, ?, 'awaiting_human', 'human')`,
        [ticket, userId, name, email, phone || null, 'Human handoff request']
      );
      enquiryId = r.insertId;
      req.session.enquiryId = enquiryId;
      req.session.ticketNumber = ticket;
    } else {
      await db.query(
        `UPDATE enquiries SET full_name=?, email=?, phone=?, status='awaiting_human', channel='human', subject='Human handoff request' WHERE id=?`,
        [name, email, phone || null, enquiryId]
      );
    }

    if (message) {
      await db.query(
        'INSERT INTO enquiry_messages (enquiry_id, sender, message) VALUES (?, "customer", ?)',
        [enquiryId, message.trim()]
      );
    }

    // Notify the business
    try {
      await emailService.sendMail({
        to: env.business.email,
        subject: `New human handoff request — ${ticket}`,
        html: `<p><b>${name}</b> requested human assistance.</p>
               <p>Email: ${email}<br>Phone: ${phone || '—'}</p>
               <p>Message: ${message || '—'}</p>
               <p>Ticket: ${ticket}</p>`,
        text: `Human handoff request from ${name} (${email}, ${phone || '—'}): ${message || ''}. Ticket ${ticket}.`,
      });
    } catch (e) {
      log.error('Handoff notification email failed', { error: e.message });
    }

    res.json({
      success: true,
      ticketNumber: ticket,
      whatsapp: `https://wa.me/${env.business.whatsapp}?text=${encodeURIComponent(`Hi, I have ticket ${ticket}. ${message || ''}`)}`,
      phone: env.business.phone,
      email: env.business.email,
    });
  } catch (err) {
    log.error('handoff error', { error: err.message });
    res.status(500).json({ error: 'Could not submit your request. Please try again.' });
  }
});

module.exports = router;
