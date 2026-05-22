import { Request, Response, NextFunction } from 'express';
import { Ticket } from '../models/ticket.model';
import { Message } from '../models/message.model';
import { ProjectUser } from '../models/projectUser.model';
import { AuditLog } from '../models/auditLog.model';
import { logger } from '../utils/logger';
import { emitTicketEvent } from '../config/socket';

// Generate unique ticket number
const generateTicketNumber = (): string => {
  const prefix = 'TKT';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

// Create Ticket
export const createTicket = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId, projectUserId, subject, category, priority, message, tags, metadata } = req.body;

    // Generate ticket number
    const ticketNumber = generateTicketNumber();

    // Calculate SLA deadlines based on priority
    const now = new Date();
    let responseHours = 24;
    let resolutionHours = 72;

    switch (priority) {
      case 'urgent': responseHours = 1; resolutionHours = 4; break;
      case 'high': responseHours = 4; resolutionHours = 24; break;
      case 'medium': responseHours = 12; resolutionHours = 48; break;
      case 'low': responseHours = 24; resolutionHours = 72; break;
    }

    const ticket = await Ticket.create({
      projectId,
      ticketNumber,
      projectUserId,
      status: 'new',
      priority: priority || 'medium',
      category: category || 'general',
      subject,
      tags: tags || [],
      aiHandled: false,
      sla: {
        responseDeadline: new Date(now.getTime() + responseHours * 60 * 60 * 1000),
        resolutionDeadline: new Date(now.getTime() + resolutionHours * 60 * 60 * 1000),
        breached: false,
      },
      metadata: metadata || {},
      attachments: [],
    });

    // Store initial message if provided
    if (message) {
      await Message.create({
        ticketId: ticket._id,
        projectId,
        senderType: 'user',
        senderId: projectUserId,
        content: message,
        contentType: 'text',
        attachments: [],
        isInternal: false,
      });
    }

    // Update project user ticket count
    await ProjectUser.findByIdAndUpdate(projectUserId, { $inc: { totalTickets: 1 } });

    // Audit log
    await AuditLog.create({
      projectId,
      actorId: projectUserId,
      actorType: 'user',
      action: 'ticket.created',
      entityType: 'ticket',
      entityId: ticket._id,
      metadata: { ticketNumber, subject, priority },
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    logger.info(`Ticket created: ${ticketNumber}`);

    // Emit real-time event
    emitTicketEvent(projectId, 'ticket.created', ticket);

    res.status(201).json({
      success: true,
      message: 'Ticket created successfully',
      data: ticket,
    });
  } catch (error) {
    logger.error('Create ticket error:', error);
    next(error);
  }
};

// Get All Tickets
export const getAllTickets = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, limit = 10, status, priority, assignedAgentId, projectId, search } = req.query;

    const query: any = {};

    if (projectId) query.projectId = projectId;
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assignedAgentId) query.assignedAgentId = assignedAgentId;
    if (search) {
      query.$or = [
        { subject: { $regex: search, $options: 'i' } },
        { ticketNumber: { $regex: search, $options: 'i' } },
      ];
    }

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
    logger.error('Get all tickets error:', error);
    next(error);
  }
};

// Get Ticket by ID
export const getTicketById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    // Get messages for this ticket
    const messages = await Message.find({ ticketId: id }).sort({ createdAt: 1 });

    res.json({
      success: true,
      data: {
        ticket,
        messages,
      },
    });
  } catch (error) {
    logger.error('Get ticket by ID error:', error);
    next(error);
  }
};

// Update Ticket
export const updateTicket = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const ticket = await Ticket.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    logger.info(`Ticket updated: ${ticket.ticketNumber}`);

    // Emit real-time event
    emitTicketEvent(ticket.projectId.toString(), 'ticket.updated', ticket);

    res.json({
      success: true,
      message: 'Ticket updated successfully',
      data: ticket,
    });
  } catch (error) {
    logger.error('Update ticket error:', error);
    next(error);
  }
};

// Assign Ticket
export const assignTicket = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { agentId } = req.body;

    const ticket = await Ticket.findByIdAndUpdate(
      id,
      { assignedAgentId: agentId, status: 'in_progress' },
      { new: true }
    );

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    // Audit log
    await AuditLog.create({
      projectId: ticket.projectId,
      actorId: agentId,
      actorType: 'agent',
      action: 'ticket.assigned',
      entityType: 'ticket',
      entityId: ticket._id,
      metadata: { agentId },
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    logger.info(`Ticket ${ticket.ticketNumber} assigned to agent ${agentId}`);

    // Emit real-time event
    emitTicketEvent(ticket.projectId.toString(), 'ticket.assigned', { ticket, agentId });

    res.json({
      success: true,
      message: 'Ticket assigned successfully',
      data: ticket,
    });
  } catch (error) {
    logger.error('Assign ticket error:', error);
    next(error);
  }
};

// Close Ticket
export const closeTicket = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const ticket = await Ticket.findByIdAndUpdate(
      id,
      { status: 'closed', closedAt: new Date() },
      { new: true }
    );

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    logger.info(`Ticket closed: ${ticket.ticketNumber}`);

    // Emit real-time event
    emitTicketEvent(ticket.projectId.toString(), 'ticket.closed', ticket);

    res.json({
      success: true,
      message: 'Ticket closed successfully',
      data: ticket,
    });
  } catch (error) {
    logger.error('Close ticket error:', error);
    next(error);
  }
};

// Reopen Ticket
export const reopenTicket = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const ticket = await Ticket.findByIdAndUpdate(
      id,
      { status: 'reopened', closedAt: null },
      { new: true }
    );

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    logger.info(`Ticket reopened: ${ticket.ticketNumber}`);

    // Emit real-time event
    emitTicketEvent(ticket.projectId.toString(), 'ticket.updated', ticket);

    res.json({
      success: true,
      message: 'Ticket reopened successfully',
      data: ticket,
    });
  } catch (error) {
    logger.error('Reopen ticket error:', error);
    next(error);
  }
};

// Rate Ticket
export const rateTicket = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { score, comment } = req.body;

    const ticket = await Ticket.findByIdAndUpdate(
      id,
      {
        rating: {
          score,
          comment: comment || '',
          ratedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    logger.info(`Ticket rated: ${ticket.ticketNumber} - Score: ${score}`);

    res.json({
      success: true,
      message: 'Ticket rated successfully',
      data: ticket,
    });
  } catch (error) {
    logger.error('Rate ticket error:', error);
    next(error);
  }
};
