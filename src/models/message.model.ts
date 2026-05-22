import { Schema, model, Document, ObjectId } from 'mongoose';

export interface IMessage extends Document {
  ticketId: ObjectId;
  projectId: ObjectId;
  senderType: string;
  senderId: ObjectId;
  content: string;
  contentType: string;
  attachments: {
    url: string;
    filename: string;
    mimeType: string;
  }[];
  aiMetadata: {
    model: string;
    promptTokens: number;
    completionTokens: number;
    confidence: number;
    intents: string[];
    entities: string[];
  };
  isInternal: boolean;
  editedAt: Date;
  readBy: {
    userId: ObjectId;
    readAt: Date;
  }[];
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    ticketId: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    senderType: { 
      type: String, 
      required: true, 
      enum: ['user', 'support_agent', 'ai_bot', 'system']
    },
    senderId: { type: Schema.Types.ObjectId, required: true },
    content: { type: String, required: true },
    contentType: { type: String, required: true, enum: ['text', 'markdown', 'html'], default: 'text' },
    attachments: [{
      url: { type: String, required: true },
      filename: { type: String, required: true },
      mimeType: { type: String, required: true },
    }],
    aiMetadata: {
      model: { type: String, default: '' },
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      confidence: { type: Number, default: 0 },
      intents: { type: [String], default: [] },
      entities: { type: [String], default: [] },
    },
    isInternal: { type: Boolean, default: false },
    editedAt: { type: Date, default: null },
    readBy: [{
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      readAt: { type: Date, default: null },
    }],
  },
  {
    timestamps: true,
  }
);

// Add indexes
messageSchema.index({ ticketId: 1, createdAt: 1 });
messageSchema.index({ projectId: 1 });

export const Message = model<IMessage>('Message', messageSchema);

export default Message;
