import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { registerSchema } from '../validators/auth.validator';
import { validateRequest } from '../middleware/validateRequest';

const router = Router();

// Register
router.post('/register', validateRequest(registerSchema), authController.register);

// Email verification
router.post('/verify-email', authController.verifyEmail);

// Resend verification email
router.post('/resend-verification', authController.resendVerification);

// Login
router.post('/login', authController.login);

// Logout
router.post('/logout', authController.logout);

// Refresh token
router.post('/refresh', authController.refreshToken);

// Password forgot
router.post('/password/forgot', authController.forgotPassword);

// Password reset
router.post('/password/reset', authController.resetPassword);

// MFA setup
router.post('/mfa/setup', authController.setupMFA);

// MFA verify
router.post('/mfa/verify', authController.verifyMFA);

export default router;
