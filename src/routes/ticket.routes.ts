import { Router } from 'express';
import * as ticketController from '../controllers/ticket.controller';

const router = Router();

// Create ticket
router.post('/', ticketController.createTicket);

// Get all tickets
router.get('/', ticketController.getAllTickets);

// Get ticket by ID
router.get('/:id', ticketController.getTicketById);

// Update ticket
router.patch('/:id', ticketController.updateTicket);

// Assign ticket
router.post('/:id/assign', ticketController.assignTicket);

// Close ticket
router.post('/:id/close', ticketController.closeTicket);

// Reopen ticket
router.post('/:id/reopen', ticketController.reopenTicket);

// Rate ticket
router.post('/:id/rate', ticketController.rateTicket);

export default router;
