import { Router } from 'express';
import { User } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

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
      .select('id username display_name role')
      .limit(20)
      .lean();
    res.json({
      code: 'OK',
      users: users.map((u) => ({
        id: String(u.id || u._id),
        username: u.username,
        display_name: u.display_name || u.username,
        role: u.role,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
