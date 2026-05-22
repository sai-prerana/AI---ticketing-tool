import { Router } from 'express';
import * as aiController from '../controllers/ai.controller';

const router = Router();

// AI respond
router.post('/respond', aiController.respond);

// AI escalate
router.post('/escalate', aiController.escalate);

// AI tools execute
router.post('/tools/execute', aiController.executeTool);

export default router;
