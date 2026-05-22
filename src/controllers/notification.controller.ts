import { Request, Response, NextFunction } from 'express';
import { Notification } from '../models/notification.model';
import { logger } from '../utils/logger';
import { emitNotification } from '../config/socket';

// Send Notification
export const sendNotification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId, recipientType, recipientId, channel, event, payload } = req.body;

    const notification = await Notification.create({
      projectId,
      recipientType,
      recipientId,
      channel,
      event,
      payload: payload || {},
      status: 'pending',
      attempts: 0,
    });

    // TODO: Queue notification job (BullMQ) to actually send via email/push/sms
    // For now, mark as sent
    notification.status = 'sent';
    notification.sentAt = new Date();
    notification.attempts = 1;
    await notification.save();

    logger.info(`Notification sent: ${event} to ${recipientId} via ${channel}`);

    // Emit real-time notification to the recipient
    emitNotification(recipientId, notification);

    res.status(201).json({
      success: true,
      message: 'Notification sent successfully',
      data: notification,
    });
  } catch (error) {
    logger.error('Send notification error:', error);
    next(error);
  }
};

// Get Notifications
export const getNotifications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { recipientId, projectId, status, page = 1, limit = 20 } = req.query;

    const query: any = {};

    if (recipientId) query.recipientId = recipientId;
    if (projectId) query.projectId = projectId;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [notifications, total] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Notification.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        notifications,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    logger.error('Get notifications error:', error);
    next(error);
  }
};
