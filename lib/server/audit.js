import AuditLog from '../../models/AuditLog.js';

export async function logAudit(entry) {
  await AuditLog.create({
    user_id: entry.user_id || null,
    user_name: entry.user_name || 'System',
    action_type: entry.action_type,
    table_name: entry.table_name,
    record_id: entry.record_id || null,
    old_values: entry.old_values || null,
    new_values: entry.new_values || null,
    metadata: entry.metadata || {},
  });
}
