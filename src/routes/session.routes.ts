import { Router } from 'express';
import * as sessionController from '../controllers/session.controller';

const router = Router();

// Initialize session
router.post('/init', sessionController.initSession);

// Validate session
router.post('/validate', sessionController.validateSession);

// Get my tickets
router.get('/me/tickets', sessionController.getMyTickets);

export default router;
