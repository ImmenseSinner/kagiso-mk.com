/**
 * Chat controller — AI assistant + human handoff.
 */
import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { ChatMessage, ChatSender } from '../models';
import { AuthedRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { respond as aiRespond } from '../services/aiService';
import { generateSessionId, generateTicketNumber } from '../utils/generateCode';
import { sendMail } from '../services/emailService';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const chatSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty'),
  sessionId: z.string().optional(),
  name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
});

export const validateChat = validate(chatSchema);

/** Send a message to the AI assistant; persists both sides. */
export async function chat(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const { message, name, email, phone } = req.body;
    const sessionId = req.body.sessionId || generateSessionId();

    // Persist customer message
    await ChatMessage.create({
      sessionId,
      userId: req.user?.id || null,
      sender: ChatSender.CUSTOMER,
      message: message.trim(),
    });

    const { reply, escalate } = await aiRespond(message.trim());

    await ChatMessage.create({
      sessionId,
      userId: req.user?.id || null,
      sender: ChatSender.AI,
      message: reply,
    });

    res.json({ reply, escalate, sessionId });
  } catch (err: any) {
    logger.error('chat error', { error: err.message });
    res.status(500).json({ error: 'The assistant is having trouble. Please try again.' });
  }
}

/** Fetch a session's chat history. */
export async function chatHistory(req: any, res: Response, next: NextFunction) {
  try {
    const messages = await ChatMessage.findAll({
      where: { sessionId: req.params.sessionId },
      order: [['createdAt', 'ASC']],
    });
    res.json({ messages });
  } catch (err) {
    next(err);
  }
}

const handoffSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  message: z.string().optional(),
  sessionId: z.string().optional(),
});

export const validateHandoff = validate(handoffSchema);

/** Escalate to a human helper — logs a ticket + notifies the business. */
export async function handoff(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const { name, email, phone, message, sessionId } = req.body;
    const ticket = generateTicketNumber();
    const sid = sessionId || generateSessionId();

    await ChatMessage.bulkCreate([
      { sessionId: sid, userId: req.user?.id || null, sender: ChatSender.CUSTOMER, message: message || 'Human assistance requested', ticketNumber: ticket },
      { sessionId: sid, userId: req.user?.id || null, sender: ChatSender.AGENT, message: `Thanks ${name}! A team member will reach out. Your ticket is ${ticket}.`, ticketNumber: ticket },
    ]);

    try {
      await sendMail({
        to: env.business.email,
        subject: `New human handoff request — ${ticket}`,
        html: `<p><b>${name}</b> requested human assistance.</p><p>Email: ${email}<br>Phone: ${phone || '—'}</p><p>Message: ${message || '—'}</p><p>Ticket: ${ticket}</p>`,
        text: `Human handoff from ${name} (${email}, ${phone || '—'}): ${message || ''}. Ticket ${ticket}.`,
      });
    } catch (e: any) {
      logger.error('Handoff notification failed', { error: e.message });
    }

    res.json({
      success: true,
      ticketNumber: ticket,
      sessionId: sid,
      whatsapp: `https://wa.me/${env.business.whatsapp}?text=${encodeURIComponent(`Hi, I have ticket ${ticket}. ${message || ''}`)}`,
      phone: env.business.phone,
      email: env.business.email,
    });
  } catch (err: any) {
    logger.error('handoff error', { error: err.message });
    res.status(500).json({ error: 'Could not submit your request.' });
  }
}
