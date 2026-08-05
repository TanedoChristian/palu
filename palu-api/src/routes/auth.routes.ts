import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as authController from '../controllers/auth.controller.js';

const smsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

export const authRouter = Router();

authRouter.post('/sms/send', smsLimiter, authController.sendOtp);
authRouter.post('/register', authController.register);
authRouter.post('/login', authController.login);
authRouter.post('/login/phone', authController.loginPhone);
