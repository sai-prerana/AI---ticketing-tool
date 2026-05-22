import { Schema, model, Document, ObjectId } from 'mongoose';

export interface IProject extends Document {
  name: string;
  slug: string;
  ownerEmail: string;
  plan: string;
  seats: number;
  branding: {
    logoUrl: string;
    primaryColor: string;
    accentColor: string;
    chatTitle: string;
  };
  domainWhitelist: string[];
  aiPolicyId: ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    ownerEmail: { type: String, required: true },
    plan: { type: String, default: 'free' },
    seats: { type: Number, default: 1 },
    branding: {
      logoUrl: { type: String, default: '' },
      primaryColor: { type: String, default: '#3b82f6' },
      accentColor: { type: String, default: '#1d4ed8' },
      chatTitle: { type: String, default: 'Support Chat' },
    },
    domainWhitelist: { type: [String], default: [] },
    aiPolicyId: { type: Schema.Types.ObjectId, ref: 'AiPolicy', required: true },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

export const Project = model<IProject>('Project', projectSchema);

export default Project;
