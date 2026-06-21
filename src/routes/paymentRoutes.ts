/**
 * Payment routes — PayPal create-order & capture.
 */
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { createPaymentOrder, capturePayment } from '../controllers/paymentController';

const router = Router();

router.use(authMiddleware);

router.post('/create-order', createPaymentOrder);
router.post('/capture', capturePayment);

export default router;
