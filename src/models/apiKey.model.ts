import { Schema, model, Document, ObjectId } from 'mongoose';

export interface IApiKey extends Document {
  projectId: ObjectId;
  keyHash: string;
  label: string;
  environment: string;
  permissions: string[];
  rateLimit: {
    requestsPerMinute: number;
    requestsPerDay: number;
  };
  ipWhitelist: string[];
  expiresAt: Date;
  isActive: boolean;
  lastUsedAt: Date;
  createdAt: Date;
}

const apiKeySchema = new Schema<IApiKey>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    keyHash: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    environment: { type: String, required: true, enum: ['live', 'test'] },
    permissions: { type: [String], default: ['read', 'write'] },
    rateLimit: {
      requestsPerMinute: { type: Number, default: 60 },
      requestsPerDay: { type: Number, default: 10000 },
    },
    ipWhitelist: { type: [String], default: [] },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    lastUsedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Add indexes (keyHash index already created by unique: true)
apiKeySchema.index({ projectId: 1 });

export const ApiKey = model<IApiKey>('ApiKey', apiKeySchema);

export default ApiKey;
