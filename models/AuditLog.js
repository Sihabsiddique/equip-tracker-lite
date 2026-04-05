import mongoose from 'mongoose';

const AuditLogSchema = new mongoose.Schema(
  {
    user_id: { type: String, default: null, index: true },
    user_name: { type: String, default: 'System' },
    action_type: { type: String, required: true, index: true },
    table_name: { type: String, required: true, index: true },
    record_id: { type: String, default: null },
    old_values: { type: Object, default: null },
    new_values: { type: Object, default: null },
    metadata: { type: Object, default: {} }
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: false
    }
  }
);

export default mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);
