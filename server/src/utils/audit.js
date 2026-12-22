import { AuditLog } from '../models/index.js';

// 任何人改任何条目都留痕：谁、何时、改前改后
export async function writeAudit(req, action, targetType, targetId, before = null, after = null) {
  const user = req.user;
  return AuditLog.create({
    actor_id: user ? String(user.id || user._id) : '',
    actor_name: user ? user.display_name || user.username : '',
    action,
    target_type: targetType,
    target_id: String(targetId),
    before: before ?? null,
    after: after ?? null,
  });
}
