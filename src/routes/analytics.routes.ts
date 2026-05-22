import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller';

const router = Router();

// Get overview analytics
router.get('/:id/analytics/overview', analyticsController.getOverview);

// Get AI usage analytics
router.get('/:id/analytics/ai-usage', analyticsController.getAIUsage);

// Get agent performance analytics
router.get('/:id/analytics/agent-performance', analyticsController.getAgentPerformance);

export default router;
