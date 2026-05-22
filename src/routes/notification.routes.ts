import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller';

const router = Router();

// Send notification
router.post('/send', notificationController.sendNotification);

// Get notifications
router.get('/', notificationController.getNotifications);

export default router;
