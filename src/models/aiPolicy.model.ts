import { Schema, model, Document, ObjectId } from 'mongoose';

export interface IAiPolicy extends Document {
  projectId: ObjectId;
  maxRefundAmount: number;
  allowedTopics: string[];
  blockedTopics: string[];
  maxAutoRepliesPerTicket: number;
  confidenceThreshold: number;
  escalationMessage: string;
  canCloseTickets: boolean;
  canRefundOrders: boolean;
  canModifyOrders: boolean;
  canAccessUserPII: boolean;
  hourlyAiCallLimit: number;
  updatedBy: ObjectId;
  updatedAt: Date;
}

const aiPolicySchema = new Schema<IAiPolicy>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    maxRefundAmount: { type: Number, default: 0 },
    allowedTopics: { type: [String], default: [] },
    blockedTopics: { type: [String], default: [] },
    maxAutoRepliesPerTicket: { type: Number, default: 5 },
    confidenceThreshold: { type: Number, default: 0.8 },
    escalationMessage: { type: String, default: 'I\'ll connect you with a human agent.' },
    canCloseTickets: { type: Boolean, default: false },
    canRefundOrders: { type: Boolean, default: false },
    canModifyOrders: { type: Boolean, default: false },
    canAccessUserPII: { type: Boolean, default: false },
    hourlyAiCallLimit: { type: Number, default: 100 },
  },
  {
    timestamps: true,
  }
);

// Add indexes
aiPolicySchema.index({ projectId: 1 });

export const AiPolicy = model<IAiPolicy>('AiPolicy', aiPolicySchema);

export default AiPolicy;
