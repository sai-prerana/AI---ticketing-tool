import { Schema, model, Document, ObjectId } from 'mongoose';

export interface IAiInteraction extends Document {
  ticketId: ObjectId;
  projectId: ObjectId;
  messageId: ObjectId;
  action: string;
  actionPayload: Record<string, any>;
  policySnapshot: Record<string, any>;
  withinLimits: boolean;
  limitViolations: string[];
  aiModel: string;
  latencyMs: number;
  cost: number;
  createdAt: Date;
}

const aiInteractionSchema = new Schema<IAiInteraction>(
  {
    ticketId: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    messageId: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    action: { type: String, required: true },
    actionPayload: { type: Schema.Types.Mixed, default: {} },
    policySnapshot: { type: Schema.Types.Mixed, default: {} },
    withinLimits: { type: Boolean, default: true },
    limitViolations: { type: [String], default: [] },
    aiModel: { type: String, required: true },
    latencyMs: { type: Number, default: 0 },
    cost: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// Add indexes
aiInteractionSchema.index({ projectId: 1, createdAt: -1 });
aiInteractionSchema.index({ ticketId: 1 });

export const AiInteraction = model<IAiInteraction>('AiInteraction', aiInteractionSchema);

export default AiInteraction;
