import { Request, Response, NextFunction } from 'express';
import { Ticket } from '../models/ticket.model';
import { Message } from '../models/message.model';
import { AiInteraction } from '../models/aiInteraction.model';
import { User } from '../models/user.model';
import { logger } from '../utils/logger';

// Get Overview Analytics
export const getOverview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params; // projectId
    const { startDate, endDate } = req.query;

    const dateFilter: any = { projectId: id };
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate as string);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate as string);
    }

    // Ticket metrics
    const [
      totalTickets,
      openTickets,
      closedTickets,
      resolvedTickets,
      aiHandledTickets,
      slaBreached,
    ] = await Promise.all([
      Ticket.countDocuments({ projectId: id }),
      Ticket.countDocuments({ projectId: id, status: { $in: ['new', 'open', 'in_progress'] } }),
      Ticket.countDocuments({ projectId: id, status: 'closed' }),
      Ticket.countDocuments({ projectId: id, status: { $in: ['resolved', 'ai_resolved'] } }),
      Ticket.countDocuments({ projectId: id, aiHandled: true }),
      Ticket.countDocuments({ projectId: id, 'sla.breached': true }),
    ]);

    // Message metrics
    const totalMessages = await Message.countDocuments({ projectId: id });

    // AI metrics
    const totalAiInteractions = await AiInteraction.countDocuments({ projectId: id });

    // Average resolution time (for closed/resolved tickets)
    const resolvedTicketDocs = await Ticket.find({
      projectId: id,
      status: { $in: ['closed', 'resolved', 'ai_resolved'] },
      closedAt: { $ne: null },
    }).select('createdAt closedAt');

    let avgResolutionTimeMs = 0;
    if (resolvedTicketDocs.length > 0) {
      const totalTime = resolvedTicketDocs.reduce((sum, t) => {
        return sum + (new Date(t.closedAt).getTime() - new Date(t.createdAt).getTime());
      }, 0);
      avgResolutionTimeMs = totalTime / resolvedTicketDocs.length;
    }

    const avgResolutionHours = Math.round(avgResolutionTimeMs / (1000 * 60 * 60) * 10) / 10;

    // Rating metrics
    const ratedTickets = await Ticket.find({
      projectId: id,
      'rating.score': { $gt: 0 },
    }).select('rating.score');

    let avgRating = 0;
    if (ratedTickets.length > 0) {
      const totalScore = ratedTickets.reduce((sum, t) => sum + (t.rating?.score || 0), 0);
      avgRating = Math.round((totalScore / ratedTickets.length) * 10) / 10;
    }

    res.json({
      success: true,
      data: {
        tickets: {
          total: totalTickets,
          open: openTickets,
          closed: closedTickets,
          resolved: resolvedTickets,
          aiHandled: aiHandledTickets,
          slaBreached,
        },
        messages: {
          total: totalMessages,
        },
        ai: {
          totalInteractions: totalAiInteractions,
          ticketsHandledByAi: aiHandledTickets,
          aiResolutionRate: totalTickets > 0 ? Math.round((aiHandledTickets / totalTickets) * 100) : 0,
        },
        performance: {
          avgResolutionHours,
          avgRating,
          totalRatings: ratedTickets.length,
        },
      },
    });
  } catch (error) {
    logger.error('Get overview analytics error:', error);
    next(error);
  }
};

// Get AI Usage Analytics
export const getAIUsage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params; // projectId

    const [
      totalInteractions,
      respondActions,
      escalateActions,
      toolExecutions,
      withinLimits,
      limitViolations,
    ] = await Promise.all([
      AiInteraction.countDocuments({ projectId: id }),
      AiInteraction.countDocuments({ projectId: id, action: 'respond' }),
      AiInteraction.countDocuments({ projectId: id, action: 'escalate' }),
      AiInteraction.countDocuments({ projectId: id, action: { $regex: /^tool\./ } }),
      AiInteraction.countDocuments({ projectId: id, withinLimits: true }),
      AiInteraction.countDocuments({ projectId: id, withinLimits: false }),
    ]);

    // Cost and latency
    const interactions = await AiInteraction.find({ projectId: id }).select('cost latencyMs createdAt');

    const totalCost = interactions.reduce((sum, i) => sum + (i.cost || 0), 0);
    const avgLatency = interactions.length > 0
      ? Math.round(interactions.reduce((sum, i) => sum + (i.latencyMs || 0), 0) / interactions.length)
      : 0;

    // Daily usage (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentInteractions = await AiInteraction.find({
      projectId: id,
      createdAt: { $gte: sevenDaysAgo },
    }).select('createdAt');

    const dailyUsage: Record<string, number> = {};
    recentInteractions.forEach((i) => {
      const day = new Date(i.createdAt).toISOString().split('T')[0];
      dailyUsage[day] = (dailyUsage[day] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        total: totalInteractions,
        actions: {
          respond: respondActions,
          escalate: escalateActions,
          toolExecutions,
        },
        limits: {
          withinLimits,
          violations: limitViolations,
        },
        cost: {
          total: Math.round(totalCost * 1000) / 1000,
          avgPerInteraction: totalInteractions > 0 ? Math.round((totalCost / totalInteractions) * 10000) / 10000 : 0,
        },
        performance: {
          avgLatencyMs: avgLatency,
        },
        dailyUsage,
      },
    });
  } catch (error) {
    logger.error('Get AI usage analytics error:', error);
    next(error);
  }
};

// Get Agent Performance Analytics
export const getAgentPerformance = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params; // projectId

    // Get all agents for this project
    const agents = await User.find({ projectId: id, role: 'support_agent' }).select('firstName lastName email');

    const agentStats = await Promise.all(
      agents.map(async (agent) => {
        const [assigned, resolved, closed] = await Promise.all([
          Ticket.countDocuments({ projectId: id, assignedAgentId: agent._id }),
          Ticket.countDocuments({ projectId: id, assignedAgentId: agent._id, status: 'resolved' }),
          Ticket.countDocuments({ projectId: id, assignedAgentId: agent._id, status: 'closed' }),
        ]);

        // Average resolution time for this agent
        const agentResolvedTickets = await Ticket.find({
          projectId: id,
          assignedAgentId: agent._id,
          closedAt: { $ne: null },
        }).select('createdAt closedAt');

        let avgResolutionHours = 0;
        if (agentResolvedTickets.length > 0) {
          const totalTime = agentResolvedTickets.reduce((sum, t) => {
            return sum + (new Date(t.closedAt).getTime() - new Date(t.createdAt).getTime());
          }, 0);
          avgResolutionHours = Math.round((totalTime / agentResolvedTickets.length) / (1000 * 60 * 60) * 10) / 10;
        }

        // Messages sent by agent
        const messageCount = await Message.countDocuments({
          projectId: id,
          senderId: agent._id,
          senderType: 'support_agent',
        });

        return {
          agentId: agent._id,
          name: `${agent.firstName} ${agent.lastName}`,
          email: agent.email,
          tickets: {
            assigned,
            resolved,
            closed,
          },
          avgResolutionHours,
          messagesSent: messageCount,
        };
      })
    );

    res.json({
      success: true,
      data: {
        totalAgents: agents.length,
        agents: agentStats,
      },
    });
  } catch (error) {
    logger.error('Get agent performance analytics error:', error);
    next(error);
  }
};
