/**
 * Chat routes — AI assistant + human handoff + history.
 */
import { Router } from 'express';
import { chatLimiter } from '../middleware/rateLimiter';
import { optionalAuth } from '../middleware/auth';
import {
  chat,
  chatHistory,
  handoff,
  validateChat,
  validateHandoff,
} from '../controllers/chatController';

const router = Router();

router.post('/message', chatLimiter, optionalAuth, validateChat, chat);
router.post('/handoff', optionalAuth, validateHandoff, handoff);
router.get('/history/:sessionId', chatHistory);

export default router;
