import AuditEvent from '../models/AuditEvent.js';

export function recordAudit({ actor, action, targetType, targetId, summary }) {
  return AuditEvent.create({ actor, action, targetType, targetId, summary });
}
