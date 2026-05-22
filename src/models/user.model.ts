import { Schema, model, Document, ObjectId } from 'mongoose';

export interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: string;
  projectId: ObjectId;
  isActive: boolean;
  emailVerified: boolean;
  emailVerificationToken: string;
  emailVerificationExpires: Date;
  mfaEnabled: boolean;
  mfaSecret: string;
  avatarUrl: string;
  permissions: string[];
  lastLoginAt: Date;
  loginAttempts: number;
  lockUntil: Date;
  resetPasswordToken: string;
  resetPasswordExpires: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, enum: ['super_admin', 'project_admin', 'support_agent', 'ai_bot'] },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    isActive: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, default: null },
    emailVerificationExpires: { type: Date, default: null },
    mfaEnabled: { type: Boolean, default: false },
    mfaSecret: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    permissions: { type: [String], default: [] },
    lastLoginAt: { type: Date, default: null },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    resetPasswordToken: { type: String, default: null },
    resetPasswordExpires: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Add compound indexes (email index already created by unique: true)
userSchema.index({ projectId: 1, role: 1 });

export const User = model<IUser>('User', userSchema);

export default User;
