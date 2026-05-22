import { Request, Response, NextFunction } from 'express';
import { Ticket } from '../models/ticket.model';
import { Message } from '../models/message.model';
import { AiPolicy } from '../models/aiPolicy.model';
import { AiInteraction } from '../models/aiInteraction.model';
import { AuditLog } from '../models/auditLog.model';
import { logger } from '../utils/logger';
import { emitTicketEvent } from '../config/socket';

// Allowed AI tools
const ALLOWED_TOOLS = ['send_message', 'close_ticket', 'escalate_ticket', 'send_email', 'suggest_action'];

// AI Respond - Generate AI response for ticket
export const respond = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ticketId, projectId } = req.body;

    // Fetch ticket
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    // Fetch AI policy for the project
    const aiPolicy = await AiPolicy.findOne({ projectId });
    if (!aiPolicy) {
      return res.status(404).json({
        success: false,
        message: 'AI policy not found for this project',
      });
    }

    // Fetch message history for context
    const messages = await Message.find({ ticketId }).sort({ createdAt: 1 }).limit(20);

    // Check AI limits
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const aiCallsToday = await AiInteraction.countDocuments({
      projectId,
      createdAt: { $gte: todayStart },
    });

    if (aiCallsToday >= aiPolicy.hourlyAiCallLimit) {
      return res.status(429).json({
        success: false,
        message: 'AI call limit exceeded for this project',
      });
    }

    // Check max auto replies per ticket
    const aiRepliesOnTicket = await AiInteraction.countDocuments({
      ticketId,
      action: 'respond',
    });

    if (aiRepliesOnTicket >= aiPolicy.maxAutoRepliesPerTicket) {
      // Auto escalate
      ticket.status = 'open';
      ticket.escalationReason = 'Max AI replies reached';
      ticket.escalatedAt = new Date();
      await ticket.save();

      return res.json({
        success: true,
        message: 'Ticket auto-escalated to human agent (max AI replies reached)',
        data: { escalated: true },
      });
    }

    const startTime = Date.now();

    // TODO: Send to actual AI service (Python FastAPI)
    // For now, simulate AI response
    const aiResponse = `Thank you for reaching out about "${ticket.subject}". I'm looking into this for you. Could you provide more details about the issue?`;
    const confidence = 0.85;

    const latencyMs = Date.now() - startTime;

    // Store AI message
    const message = await Message.create({
      ticketId,
      projectId,
      senderId: '000000000000000000000000', // AI bot placeholder
      senderType: 'ai_bot',
      content: aiResponse,
      contentType: 'text',
      attachments: [],
      aiMetadata: {
        model: 'gpt-4',
        promptTokens: 150,
        completionTokens: 50,
        confidence,
        intents: ['inquiry', 'support'],
        entities: [],
      },
      isInternal: false,
    });

    // Update ticket
    ticket.aiHandled = true;
    ticket.status = 'ai_chat';
    await ticket.save();

    // Log AI interaction
    await AiInteraction.create({
      ticketId,
      projectId,
      messageId: message._id,
      action: 'respond',
      actionPayload: { response: aiResponse },
      policySnapshot: aiPolicy.toObject(),
      withinLimits: true,
      limitViolations: [],
      aiModel: 'gpt-4',
      latencyMs,
      cost: 0.003,
    });

    // Audit log
    await AuditLog.create({
      projectId,
      actorId: '000000000000000000000000',
      actorType: 'ai',
      action: 'ai.responded',
      entityType: 'ticket',
      entityId: ticketId,
      metadata: { confidence, model: 'gpt-4' },
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    logger.info(`AI responded to ticket: ${ticket.ticketNumber}`);

    res.json({
      success: true,
      message: 'AI response generated',
      data: {
        response: aiResponse,
        confidence,
        messageId: message._id,
        escalated: false,
      },
    });
  } catch (error) {
    logger.error('AI respond error:', error);
    next(error);
  }
};

// AI Escalate - Escalate ticket to human support
export const escalate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ticketId, reason, confidence } = req.body;

    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    // Update ticket
    ticket.status = 'open';
    ticket.escalationReason = reason || 'AI confidence below threshold';
    ticket.escalatedAt = new Date();
    ticket.aiHandled = false;
    await ticket.save();

    // Log AI interaction
    await AiInteraction.create({
      ticketId,
      projectId: ticket.projectId,
      action: 'escalate',
      actionPayload: { reason, confidence },
      policySnapshot: {},
      withinLimits: true,
      limitViolations: [],
      aiModel: 'gpt-4',
      latencyMs: 0,
      cost: 0,
    });

    // Audit log
    await AuditLog.create({
      projectId: ticket.projectId,
      actorId: '000000000000000000000000',
      actorType: 'ai',
      action: 'ai.escalated',
      entityType: 'ticket',
      entityId: ticketId,
      metadata: { reason, confidence },
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    logger.info(`Ticket escalated: ${ticket.ticketNumber} - Reason: ${reason}`);

    // Emit real-time escalation event
    emitTicketEvent(ticket.projectId.toString(), 'ticket.escalated', ticket);

    res.json({
      success: true,
      message: 'Ticket escalated to human support',
      data: ticket,
    });
  } catch (error) {
    logger.error('AI escalate error:', error);
    next(error);
  }
};

// AI Tools Execute - Execute backend-approved AI tool
export const executeTool = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ticketId, projectId, tool, payload } = req.body;

    // Validate tool is in allowlist
    if (!ALLOWED_TOOLS.includes(tool)) {
      logger.warn(`AI attempted unauthorized tool: ${tool}`);

      await AuditLog.create({
        projectId,
        actorId: '000000000000000000000000',
        actorType: 'ai',
        action: 'ai.tool_rejected',
        entityType: 'ticket',
        entityId: ticketId,
        metadata: { tool, reason: 'Tool not in allowlist' },
        ipAddress: req.ip || '',
        userAgent: req.get('user-agent') || '',
      });

      return res.status(403).json({
        success: false,
        message: `Tool "${tool}" is not allowed. Allowed tools: ${ALLOWED_TOOLS.join(', ')}`,
      });
    }

    // Fetch AI policy
    const aiPolicy = await AiPolicy.findOne({ projectId });
    if (!aiPolicy) {
      return res.status(404).json({
        success: false,
        message: 'AI policy not found',
      });
    }

    // Validate permissions based on tool
    const violations: string[] = [];

    if (tool === 'close_ticket' && !aiPolicy.canCloseTickets) {
      violations.push('AI is not allowed to close tickets');
    }

    if (violations.length > 0) {
      await AiInteraction.create({
        ticketId,
        projectId,
        action: `tool.${tool}`,
        actionPayload: payload,
        policySnapshot: aiPolicy.toObject(),
        withinLimits: false,
        limitViolations: violations,
        aiModel: 'gpt-4',
        latencyMs: 0,
        cost: 0,
      });

      return res.status(403).json({
        success: false,
        message: 'Tool execution denied by policy',
        violations,
      });
    }

    // Execute the tool
    let result: any = {};

    switch (tool) {
      case 'send_message':
        const message = await Message.create({
          ticketId,
          projectId,
          senderId: '000000000000000000000000',
          senderType: 'ai_bot',
          content: payload.content,
          contentType: 'text',
          attachments: [],
          isInternal: false,
        });
        result = { messageId: message._id };
        break;

      case 'close_ticket':
        await Ticket.findByIdAndUpdate(ticketId, { status: 'ai_resolved', closedAt: new Date() });
        result = { closed: true };
        break;

      case 'escalate_ticket':
        await Ticket.findByIdAndUpdate(ticketId, {
          status: 'open',
          escalationReason: payload.reason || 'AI escalation',
          escalatedAt: new Date(),
        });
        result = { escalated: true };
        break;

      case 'suggest_action':
        result = { suggestion: payload.suggestion, noted: true };
        break;

      default:
        result = { executed: true };
    }

    // Log interaction
    await AiInteraction.create({
      ticketId,
      projectId,
      action: `tool.${tool}`,
      actionPayload: payload,
      policySnapshot: aiPolicy.toObject(),
      withinLimits: true,
      limitViolations: [],
      aiModel: 'gpt-4',
      latencyMs: 0,
      cost: 0,
    });

    logger.info(`AI tool executed: ${tool} for ticket ${ticketId}`);

    res.json({
      success: true,
      message: `Tool "${tool}" executed successfully`,
      data: result,
    });
  } catch (error) {
    logger.error('AI execute tool error:', error);
    next(error);
  }
};
