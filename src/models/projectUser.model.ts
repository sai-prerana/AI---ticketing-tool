import { Schema, model, Document, ObjectId } from 'mongoose';

export interface IProjectUser extends Document {
  projectId: ObjectId;
  externalUserId: string;
  displayName: string;
  email: string;
  phone: string;
  metadata: Record<string, any>;
  totalTickets: number;
  isBlocked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const projectUserSchema = new Schema<IProjectUser>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    externalUserId: { type: String, required: true },
    displayName: { type: String, required: true },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    metadata: { type: Schema.Types.Mixed, default: {} },
    totalTickets: { type: Number, default: 0 },
    isBlocked: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

// Add indexes
projectUserSchema.index({ projectId: 1, externalUserId: 1 });
projectUserSchema.index({ projectId: 1 });

export const ProjectUser = model<IProjectUser>('ProjectUser', projectUserSchema);

export default ProjectUser;
