import { Schema, model, Document, ObjectId } from 'mongoose';

export interface IWebhook extends Document {
  projectId: ObjectId;
  url: string;
  secret: string;
  events: string[];
  isActive: boolean;
  failureCount: number;
  lastTriggeredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const webhookSchema = new Schema<IWebhook>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    url: { type: String, required: true },
    secret: { type: String, required: true },
    events: { type: [String], required: true },
    isActive: { type: Boolean, default: true },
    failureCount: { type: Number, default: 0 },
    lastTriggeredAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Add indexes
webhookSchema.index({ projectId: 1 });
webhookSchema.index({ isActive: 1 });

export const Webhook = model<IWebhook>('Webhook', webhookSchema);

export default Webhook;
