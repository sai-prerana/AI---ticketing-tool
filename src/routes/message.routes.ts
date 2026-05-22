import { Router } from 'express';
import * as messageController from '../controllers/message.controller';

const router = Router();

// Create message
router.post('/:ticketId/messages', messageController.createMessage);

// Get messages
router.get('/:ticketId/messages', messageController.getMessages);

// Mark message as read
router.post('/:ticketId/messages/:messageId/read', messageController.markMessageAsRead);

export default router;
