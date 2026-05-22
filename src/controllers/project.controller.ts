import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { Project } from '../models/project.model';
import { ApiKey } from '../models/apiKey.model';
import { AiPolicy } from '../models/aiPolicy.model';
import { AuditLog } from '../models/auditLog.model';
import { logger } from '../utils/logger';

// Create Project
export const createProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, ownerEmail, plan, seats, branding, domainWhitelist } = req.body;

    // Check if project slug already exists
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const existingProject = await Project.findOne({ slug });
    if (existingProject) {
      return res.status(409).json({
        success: false,
        message: 'A project with this name already exists',
      });
    }

    // Create default AI policy
    const aiPolicy = await AiPolicy.create({
      projectId: '000000000000000000000000', // will update after project creation
      maxRefundAmount: 0,
      allowedTopics: [],
      blockedTopics: [],
      maxAutoRepliesPerTicket: 5,
      confidenceThreshold: 0.8,
      escalationMessage: "I'll connect you with a human agent.",
      canCloseTickets: false,
      canRefundOrders: false,
      canModifyOrders: false,
      canAccessUserPII: false,
      hourlyAiCallLimit: 100,
    });

    // Create project
    const project = await Project.create({
      name,
      slug,
      ownerEmail,
      plan: plan || 'free',
      seats: seats || 1,
      branding: branding || {},
      domainWhitelist: domainWhitelist || [],
      aiPolicyId: aiPolicy._id,
      isActive: true,
    });

    // Update AI policy with correct projectId
    aiPolicy.projectId = project._id as any;
    await aiPolicy.save();

    // Generate API key for the project
    const rawKey = `sk_live_${crypto.randomBytes(32).toString('hex')}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

    await ApiKey.create({
      projectId: project._id,
      keyHash,
      label: 'Default API Key',
      environment: 'live',
      permissions: ['read', 'write'],
      rateLimit: { requestsPerMinute: 60, requestsPerDay: 10000 },
      ipWhitelist: [],
      isActive: true,
    });

    // Create audit log
    await AuditLog.create({
      projectId: project._id,
      actorId: project._id, // placeholder
      actorType: 'admin',
      action: 'project.created',
      entityType: 'project',
      entityId: project._id,
      metadata: { name, ownerEmail, plan },
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    logger.info(`Project created: ${name}`);

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: {
        project,
        apiKey: rawKey, // Only shown once at creation
      },
    });
  } catch (error) {
    logger.error('Create project error:', error);
    next(error);
  }
};

// Get All Projects
export const getAllProjects = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query;

    const query: any = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { ownerEmail: { $regex: search, $options: 'i' } },
      ];
    }

    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;

    const skip = (Number(page) - 1) * Number(limit);

    const [projects, total] = await Promise.all([
      Project.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Project.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        projects,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    logger.error('Get all projects error:', error);
    next(error);
  }
};

// Get Project by ID
export const getProjectById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id).populate('aiPolicyId');
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    res.json({
      success: true,
      data: project,
    });
  } catch (error) {
    logger.error('Get project by ID error:', error);
    next(error);
  }
};

// Update Project
export const updateProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const project = await Project.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Audit log
    await AuditLog.create({
      projectId: project._id,
      actorId: project._id,
      actorType: 'admin',
      action: 'project.updated',
      entityType: 'project',
      entityId: project._id,
      metadata: updates,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    logger.info(`Project updated: ${project.name}`);

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: project,
    });
  } catch (error) {
    logger.error('Update project error:', error);
    next(error);
  }
};

// Delete Project (soft delete)
export const deleteProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const project = await Project.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Audit log
    await AuditLog.create({
      projectId: project._id,
      actorId: project._id,
      actorType: 'admin',
      action: 'project.deactivated',
      entityType: 'project',
      entityId: project._id,
      metadata: {},
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    logger.info(`Project deactivated: ${project.name}`);

    res.json({
      success: true,
      message: 'Project deactivated successfully',
    });
  } catch (error) {
    logger.error('Delete project error:', error);
    next(error);
  }
};
