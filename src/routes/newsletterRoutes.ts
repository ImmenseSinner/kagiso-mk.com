/**
 * Newsletter routes.
 */
import { Router } from 'express';
import { subscribe, unsubscribe, validateSubscribe } from '../controllers/newsletterController';

const router = Router();

router.post('/subscribe', validateSubscribe, subscribe);
router.post('/unsubscribe', unsubscribe);

export default router;
