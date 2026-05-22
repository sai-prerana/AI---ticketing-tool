import { Schema, model, Document, ObjectId } from 'mongoose';

export interface ITicket extends Document {
  projectId: ObjectId;
  ticketNumber: string;
  projectUserId: ObjectId;
  assignedAgentId: ObjectId;
  status: string;
  priority: string;
  category: string;
  subject: string;
  tags: string[];
  aiHandled: boolean;
  escalationReason: string;
  sla: {
    responseDeadline: Date;
    resolutionDeadline: Date;
    breached: boolean;
  };
  metadata: Record<string, any>;
  attachments: {
    url: string;
    filename: string;
    mimeType: string;
    size: number;
  }[];
  rating: {
    score: number;
    comment: string;
    ratedAt: Date;
  };
  closedAt: Date;
  resolvedAt: Date;
  escalatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ticketSchema = new Schema<ITicket>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    ticketNumber: { type: String, required: true, unique: true },
    projectUserId: { type: Schema.Types.ObjectId, ref: 'ProjectUser', required: true },
    assignedAgentId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { 
      type: String, 
      required: true, 
      enum: ['new', 'ai_chat', 'ai_resolved', 'open', 'in_progress', 'waiting_user', 'resolved', 'closed', 'reopened'],
      default: 'new'
    },
    priority: { type: String, required: true, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
    category: { type: String, required: true },
    subject: { type: String, required: true },
    tags: { type: [String], default: [] },
    aiHandled: { type: Boolean, default: false },
    escalationReason: { type: String, default: '' },
    sla: {
      responseDeadline: { type: Date, required: true },
      resolutionDeadline: { type: Date, required: true },
      breached: { type: Boolean, default: false },
    },
    metadata: { type: Schema.Types.Mixed, default: {} },
    attachments: [{
      url: { type: String, required: true },
      filename: { type: String, required: true },
      mimeType: { type: String, required: true },
      size: { type: Number, required: true },
    }],
    rating: {
      score: { type: Number, default: 0 },
      comment: { type: String, default: '' },
      ratedAt: { type: Date, default: null },
    },
    closedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    escalatedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Add indexes (ticketNumber index already created by unique: true)
ticketSchema.index({ projectId: 1, status: 1 });
ticketSchema.index({ projectId: 1, assignedAgentId: 1 });
ticketSchema.index({ projectId: 1, createdAt: -1 });

export const Ticket = model<ITicket>('Ticket', ticketSchema);

export default Ticket;
