import { Router } from 'express';
import * as projectController from '../controllers/project.controller';

const router = Router();

// Create project
router.post('/', projectController.createProject);

// Get all projects
router.get('/', projectController.getAllProjects);

// Get project by ID
router.get('/:id', projectController.getProjectById);

// Update project
router.patch('/:id', projectController.updateProject);

// Delete project (soft delete)
router.delete('/:id', projectController.deleteProject);

export default router;
