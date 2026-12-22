import mongoose from 'mongoose';

const { Schema } = mongoose;

// 任何人改任何条目都写审计日志：谁、何时、改前改后（README「权限」硬规则）
const auditLogSchema = new Schema(
  {
    actor_id: { type: String, default: '' },
    actor_name: { type: String, trim: true, default: '' },
    action: { type: String, required: true, trim: true },
    target_type: { type: String, trim: true, default: '' },
    target_id: { type: String, trim: true, default: '' },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'audit_logs' }
);

auditLogSchema.index({ actor_id: 1, created_at: -1 });
auditLogSchema.index({ target_type: 1, target_id: 1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
