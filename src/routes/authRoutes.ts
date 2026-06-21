/**
 * Auth + OTP routes.
 */
import { Router } from 'express';
import { authLimiter, otpLimiter } from '../middleware/rateLimiter';
import { register, login, me, validateRegister, validateLogin } from '../controllers/authController';
import { sendOtp, verifyOtpHandler, validateSendOtp, validateVerifyOtp } from '../controllers/otpController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.use(authLimiter);

router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.get('/me', authMiddleware, me);

// OTP
router.post('/otp/send', otpLimiter, validateSendOtp, sendOtp);
router.post('/otp/verify', otpLimiter, validateVerifyOtp, verifyOtpHandler);

export default router;
