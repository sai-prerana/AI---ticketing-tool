import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiKey } from '../models/apiKey.model';
import { ProjectUser } from '../models/projectUser.model';
import { Ticket } from '../models/ticket.model';
import config from '../config/environment';
import { logger } from '../utils/logger';
import crypto from 'crypto';

// Initialize Session
export const initSession = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { apiKey, externalUserId, displayName, email, phone, metadata } = req.body;

    // Validate API key
    const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');
    const apiKeyDoc = await ApiKey.findOne({ keyHash, isActive: true });

    if (!apiKeyDoc) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or inactive API key',
      });
    }

    // Check expiration
    if (apiKeyDoc.expiresAt && apiKeyDoc.expiresAt < new Date()) {
      return res.status(401).json({
        success: false,
        message: 'API key has expired',
      });
    }

    // Update last used
    apiKeyDoc.lastUsedAt = new Date();
    await apiKeyDoc.save();

    // Find or create ProjectUser
    let projectUser = await ProjectUser.findOne({
      projectId: apiKeyDoc.projectId,
      externalUserId,
    });

    if (!projectUser) {
      projectUser = await ProjectUser.create({
        projectId: apiKeyDoc.projectId,
        externalUserId,
        displayName: displayName || externalUserId,
        email: email || '',
        phone: phone || '',
        metadata: metadata || {},
        totalTickets: 0,
        isBlocked: false,
      });
    } else {
      // Update user info if provided
      if (displayName) projectUser.displayName = displayName;
      if (email) projectUser.email = email;
      if (phone) projectUser.phone = phone;
      if (metadata) projectUser.metadata = metadata;
      await projectUser.save();
    }

    // Check if user is blocked
    if (projectUser.isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'User is blocked',
      });
    }

    // Generate session token
    const sessionToken = jwt.sign(
      {
        projectUserId: projectUser._id,
        projectId: apiKeyDoc.projectId,
        externalUserId,
      },
      config.jwtSecret,
      { expiresIn: '24h' as any }
    );

    logger.info(`Session initialized for user: ${externalUserId}`);

    res.json({
      success: true,
      message: 'Session initialized',
      data: {
        sessionToken,
        user: {
          id: projectUser._id,
          displayName: projectUser.displayName,
          email: projectUser.email,
          externalUserId: projectUser.externalUserId,
        },
      },
    });
  } catch (error) {
    logger.error('Session init error:', error);
    next(error);
  }
};

// Validate Session
export const validateSession = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sessionToken } = req.body;

    if (!sessionToken) {
      return res.status(400).json({
        success: false,
        message: 'Session token is required',
      });
    }

    const decoded = jwt.verify(sessionToken, config.jwtSecret) as any;

    const projectUser = await ProjectUser.findById(decoded.projectUserId);
    if (!projectUser) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session',
      });
    }

    if (projectUser.isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'User is blocked',
      });
    }

    res.json({
      success: true,
      message: 'Session is valid',
      data: {
        projectUserId: projectUser._id,
        projectId: decoded.projectId,
        externalUserId: projectUser.externalUserId,
        displayName: projectUser.displayName,
      },
    });
  } catch (error) {
    logger.error('Session validate error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid or expired session token',
    });
  }
};

// Get My Tickets
export const getMyTickets = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sessionToken } = req.body;

    if (!sessionToken) {
      // Try from Authorization header
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({
          success: false,
          message: 'Session token is required',
        });
      }
    }

    const token = sessionToken || req.headers.authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, config.jwtSecret) as any;

    const { page = 1, limit = 10, status } = req.query;
    const query: any = {
      projectUserId: decoded.projectUserId,
      projectId: decoded.projectId,
    };

    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [tickets, total] = await Promise.all([
      Ticket.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Ticket.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        tickets,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    logger.error('Get my tickets error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid or expired session token',
    });
  }
};
