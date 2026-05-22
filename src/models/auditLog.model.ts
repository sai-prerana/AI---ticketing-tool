import { Schema, model, Document, ObjectId } from 'mongoose';

export interface IAuditLog extends Document {
  projectId: ObjectId;
  actorId: ObjectId;
  actorType: string;
  action: string;
  entityType: string;
  entityId: ObjectId;
  metadata: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    actorId: { type: Schema.Types.ObjectId, required: true },
    actorType: { type: String, required: true, enum: ['user', 'agent', 'admin', 'system', 'ai'] },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

// Add indexes
auditLogSchema.index({ projectId: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });

export const AuditLog = model<IAuditLog>('AuditLog', auditLogSchema);

export default AuditLog;
