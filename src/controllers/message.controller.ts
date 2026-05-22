import { Request, Response, NextFunction } from 'express';
import { Message } from '../models/message.model';
import { Ticket } from '../models/ticket.model';
import { logger } from '../utils/logger';
import { emitMessageEvent } from '../config/socket';

// Create Message
export const createMessage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ticketId } = req.params;
    const { senderId, senderType, content, contentType, attachments, isInternal } = req.body;

    // Verify ticket exists
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    // Create message
    const message = await Message.create({
      ticketId,
      projectId: ticket.projectId,
      senderId,
      senderType: senderType || 'user',
      content,
      contentType: contentType || 'text',
      attachments: attachments || [],
      isInternal: isInternal || false,
      readBy: [],
    });

    // Update ticket status if it's a new ticket getting first agent reply
    if (senderType === 'support_agent' && ticket.status === 'new') {
      ticket.status = 'in_progress';
      await ticket.save();
    }

    logger.info(`Message created for ticket: ${ticket.ticketNumber}`);

    // Emit real-time event to all users in the ticket room
    emitMessageEvent(ticketId, 'message.created', message);

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message,
    });
  } catch (error) {
    logger.error('Create message error:', error);
    next(error);
  }
};

// Get Messages
export const getMessages = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ticketId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Verify ticket exists
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [messages, total] = await Promise.all([
      Message.find({ ticketId }).sort({ createdAt: 1 }).skip(skip).limit(Number(limit)),
      Message.countDocuments({ ticketId }),
    ]);

    res.json({
      success: true,
      data: {
        messages,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    logger.error('Get messages error:', error);
    next(error);
  }
};

// Mark Message as Read
export const markMessageAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { messageId } = req.params;
    const { userId } = req.body;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
      });
    }

    // Check if already read by this user
    const alreadyRead = message.readBy.some(
      (r: any) => r.userId.toString() === userId
    );

    if (!alreadyRead) {
      message.readBy.push({ userId, readAt: new Date() } as any);
      await message.save();
    }

    // Emit real-time event
    emitMessageEvent(message.ticketId.toString(), 'message.read', { messageId, userId });

    res.json({
      success: true,
      message: 'Message marked as read',
    });
  } catch (error) {
    logger.error('Mark message as read error:', error);
    next(error);
  }
};
