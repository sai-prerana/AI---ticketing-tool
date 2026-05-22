import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import axios from 'axios';
import { Webhook } from '../models/webhook.model';
import { Project } from '../models/project.model';
import { logger } from '../utils/logger';

// Create Webhook
export const createWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params; // projectId
    const { url, events } = req.body;

    // Verify project exists
    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Generate webhook secret
    const secret = crypto.randomBytes(32).toString('hex');

    const webhook = await Webhook.create({
      projectId: id,
      url,
      secret,
      events: events || [],
      isActive: true,
      failureCount: 0,
    });

    logger.info(`Webhook created for project: ${project.name}`);

    res.status(201).json({
      success: true,
      message: 'Webhook created successfully',
      data: {
        ...webhook.toObject(),
        secret, // Only shown once at creation
      },
    });
  } catch (error) {
    logger.error('Create webhook error:', error);
    next(error);
  }
};

// Get Webhooks for Project
export const getWebhooks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params; // projectId

    const webhooks = await Webhook.find({ projectId: id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: webhooks,
    });
  } catch (error) {
    logger.error('Get webhooks error:', error);
    next(error);
  }
};

// Delete Webhook
export const deleteWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id, webhookId } = req.params;

    const webhook = await Webhook.findOneAndDelete({ _id: webhookId, projectId: id });
    if (!webhook) {
      return res.status(404).json({
        success: false,
        message: 'Webhook not found',
      });
    }

    logger.info(`Webhook deleted: ${webhookId}`);

    res.json({
      success: true,
      message: 'Webhook deleted successfully',
    });
  } catch (error) {
    logger.error('Delete webhook error:', error);
    next(error);
  }
};

// Test Webhook
export const testWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id, webhookId } = req.params;

    const webhook = await Webhook.findOne({ _id: webhookId, projectId: id });
    if (!webhook) {
      return res.status(404).json({
        success: false,
        message: 'Webhook not found',
      });
    }

    // Send test payload
    const testPayload = {
      event: 'webhook.test',
      timestamp: new Date().toISOString(),
      projectId: id,
      data: {
        message: 'This is a test webhook payload',
      },
    };

    // Generate signature
    const signature = crypto
      .createHmac('sha256', webhook.secret)
      .update(JSON.stringify(testPayload))
      .digest('hex');

    try {
      const response = await axios.post(webhook.url, testPayload, {
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
        },
        timeout: 10000,
        validateStatus: (status) => status < 500, // Accept any non-5xx response
      });

      webhook.lastTriggeredAt = new Date();
      await webhook.save();

      logger.info(`Webhook test sent: ${webhook.url}`);

      res.json({
        success: true,
        message: 'Test webhook sent successfully',
        data: {
          statusCode: response.status,
        },
      });
    } catch (axiosError: any) {
      webhook.failureCount = (webhook.failureCount || 0) + 1;
      await webhook.save();

      res.status(502).json({
        success: false,
        message: 'Webhook delivery failed',
        error: axiosError.message,
      });
    }
  } catch (error) {
    logger.error('Test webhook error:', error);
    next(error);
  }
};
