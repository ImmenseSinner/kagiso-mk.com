/**
 * Appointment routes — open to everyone; login optional.
 */
import { Router } from 'express';
import { optionalAuth } from '../middleware/auth';
import { appointmentLimiter } from '../middleware/rateLimiter';
import {
  createAppointment,
  getAppointment,
  listAppointments,
  validateCreateAppointment,
} from '../controllers/appointmentController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/', appointmentLimiter, optionalAuth, validateCreateAppointment, createAppointment);
router.get('/:code', getAppointment);
router.get('/', authMiddleware, listAppointments); // user's own appointments

export default router;
