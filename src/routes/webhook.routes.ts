import { Router } from 'express';
import * as webhookController from '../controllers/webhook.controller';

const router = Router();

// Get webhooks for project
router.get('/:id/webhooks', webhookController.getWebhooks);

// Create webhook
router.post('/:id/webhooks', webhookController.createWebhook);

// Delete webhook
router.delete('/:id/webhooks/:webhookId', webhookController.deleteWebhook);

// Test webhook
router.post('/:id/webhooks/:webhookId/test', webhookController.testWebhook);

export default router;
