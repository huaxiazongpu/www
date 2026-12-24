import { Router } from 'express';
import { Follow, MeritLog, User } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { findUserById, loadUsersByIds, userPublic } from '../utils/users.js';

const router = Router();

function uid(req) {
  return String(req.user.id || req.user._id);
}

// 按用户名 / 昵称搜索账号：用于「绑定其他散户」「添加管理员」时选人。
// 非本族账号也能搜到——这正是认领外族散户的入口。只回传公开字段。
router.get('/search', requireAuth, async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ code: 'OK', users: [] });
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const users = await User.find({
      status: 'active',
      id: { $exists: true },
      $or: [
        { username: { $regex: escaped, $options: 'i' } },
        { display_name: { $regex: escaped, $options: 'i' } },
      ],
    })
      .select('id username display_name role merit_points')
      .limit(20)
      .lean();
    res.json({
      code: 'OK',
      users: users.map((u) => ({
        id: String(u.id || u._id),
        username: u.username,
        display_name: u.display_name || u.username,
        role: u.role,
        merit_points: u.merit_points || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/merit', requireAuth, async (req, res, next) => {
  try {
    const logs = await MeritLog.find({ user_id: uid(req) }).sort({ created_at: -1 }).limit(50).lean();
    res.json({
      code: 'OK',
      merit_points: req.user.merit_points || 0,
      logs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        points: l.points,
        note: l.note || '',
        created_at: l.created_at,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/following', requireAuth, async (req, res, next) => {
  try {
    const rows = await Follow.find({ follower_id: uid(req) }).sort({ created_at: -1 }).lean();
    const users = await loadUsersByIds(rows.map((r) => r.followee_id));
    res.json({
      code: 'OK',
      users: rows.map((r) => users[r.followee_id]).filter(Boolean),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/followers', requireAuth, async (req, res, next) => {
  try {
    const rows = await Follow.find({ followee_id: uid(req) }).sort({ created_at: -1 }).lean();
    const users = await loadUsersByIds(rows.map((r) => r.follower_id));
    res.json({
      code: 'OK',
      users: rows.map((r) => users[r.follower_id]).filter(Boolean),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/follow', requireAuth, async (req, res, next) => {
  try {
    const me = uid(req);
    const target = await findUserById(req.params.id);
    if (!target || target.status !== 'active') {
      return res.status(404).json({ code: 'NOT_FOUND', message: '对方账号不存在' });
    }
    const otherId = String(target.id || target._id);
    if (otherId === me) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '不能关注自己' });
    }
    try {
      await Follow.create({ follower_id: me, followee_id: otherId });
    } catch (err) {
      if (!(err && err.code === 11000)) throw err;
    }
    res.json({ code: 'OK', following: true, user: userPublic(target) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/follow', requireAuth, async (req, res, next) => {
  try {
    const target = await findUserById(req.params.id);
    if (!target) return res.status(404).json({ code: 'NOT_FOUND', message: '对方账号不存在' });
    const otherId = String(target.id || target._id);
    await Follow.deleteOne({ follower_id: uid(req), followee_id: otherId });
    res.json({ code: 'OK', following: false });
  } catch (err) {
    next(err);
  }
});

export default router;
