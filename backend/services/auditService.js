import { query } from '../config/db.js';

/**
 * Persists an immutable audit trail entry in audit_logs.
 */
export async function logAudit({
  actorUserId = null,
  actorRole = 'SYSTEM',
  action,
  entityType,
  entityId = null,
  oldValues = null,
  newValues = null,
  reason = null,
  ipAddress = null,
}) {
  try {
    await query(
      `INSERT INTO audit_logs
        (actor_user_id, actor_role, action, entity_type, entity_id, old_values_json, new_values_json, reason, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        actorUserId,
        actorRole,
        action,
        entityType,
        entityId ? String(entityId) : null,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        reason,
        ipAddress,
      ]
    );
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
}

/**
 * Creates one or more in-app notifications for target user IDs.
 */
export async function notifyUsers({
  userIds = [],
  title,
  message,
  category = 'SYSTEM',
  referenceType = null,
  referenceId = null,
}) {
  if (!userIds.length) return;
  const uniqueIds = [...new Set(userIds.filter(Boolean))];
  for (const userId of uniqueIds) {
    await query(
      `INSERT INTO notifications (user_id, title, message, category, reference_type, reference_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, title, message, category, referenceType, referenceId]
    );
  }
}
