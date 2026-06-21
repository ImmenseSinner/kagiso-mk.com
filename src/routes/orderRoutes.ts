/**
 * Order routes — create, list, detail, status update, certificate verify/download.
 */
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  createOrder,
  listOrders,
  
  updateOrderStatus,
  verifyCertificate,
  downloadCertificate,
} from '../controllers/orderController';
import serviceRoutes from './serviceRoutes';
import orderRoutes from './orderRoutes';
import paymentRoutes from './paymentRoutes';
import appointmentRoutes from './appointmentRoutes';
import chatRoutes from './chatRoutes';
import newsletterRoutes from './newsletterRoutes';
const router = Router();

router.post('/', authMiddleware, validateCreateOrder, createOrder);
router.get('/', authMiddleware, listOrders);
router.get('/:orderNumber', authMiddleware, getOrder);
router.patch('/:orderNumber/status', authMiddleware, updateOrderStatus); // owner can advance progress

// Public certificate verification
router.get('/certificate/verify/:code', verifyCertificate);
// Owner download
router.get('/certificate/:code/download', authMiddleware, downloadCertificate);

export default router;
