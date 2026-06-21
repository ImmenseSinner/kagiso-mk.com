/**
 * Newsletter controller — subscribe / unsubscribe.
 */
import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { Newsletter } from '../models';
import { validate } from '../middleware/validation';
import { sendNewsletterWelcome } from '../services/emailService';
import { logger } from '../utils/logger';

const subscribeSchema = z.object({ email: z.string().email('Valid email required') });

export const validateSubscribe = validate(subscribeSchema);

/** Subscribe (or re-activate) an email. */
export async function subscribe(req: any, res: Response, next: NextFunction) {
  try {
    const email = (req.body.email as string).toLowerCase().trim();
    const [entry, created] = await Newsletter.findOrCreate({ where: { email }, defaults: { email, active: true } });
    if (!created && !entry.active) await entry.update({ active: true });

    try {
      await sendNewsletterWelcome(email);
    } catch (e: any) {
      logger.error('Newsletter welcome email failed', { error: e.message });
    }
    res.status(201).json({ message: 'Subscribed! Check your inbox for a welcome message.' });
  } catch (err) {
    next(err);
  }
}

/** Unsubscribe an email. */
export async function unsubscribe(req: any, res: Response, next: NextFunction) {
  try {
    const entry = await Newsletter.findOne({ where: { email: (req.body.email as string).toLowerCase().trim() } });
    if (!entry) return res.status(404).json({ error: 'Email not found.' });
    await entry.update({ active: false });
    res.json({ message: 'You have been unsubscribed.' });
  } catch (err) {
    next(err);
  }
}
