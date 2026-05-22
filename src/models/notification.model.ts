import { Schema, model, Document, ObjectId } from 'mongoose';

export interface INotification extends Document {
  projectId: ObjectId;
  recipientType: string;
  recipientId: ObjectId;
  channel: string;
  event: string;
  payload: Record<string, any>;
  status: string;
  attempts: number;
  sentAt: Date;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    recipientType: { type: String, required: true, enum: ['user', 'agent', 'admin'] },
    recipientId: { type: Schema.Types.ObjectId, required: true },
    channel: { type: String, required: true, enum: ['email', 'push', 'sms', 'in_app'] },
    event: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
    status: { 
      type: String, 
      required: true, 
      enum: ['pending', 'sent', 'failed', 'delivered', 'read'],
      default: 'pending'
    },
    attempts: { type: Number, default: 0 },
    sentAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Add indexes
notificationSchema.index({ projectId: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, status: 1 });

export const Notification = model<INotification>('Notification', notificationSchema);

export default Notification;
