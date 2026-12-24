import { Router } from 'express';
import { z } from 'zod';
import { Message } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { newMessageId } from '../utils/ids.js';
import { findUserById, loadUsersByIds, userPublic } from '../utils/users.js';

const router = Router();

function uid(req) {
  return String(req.user.id || req.user._id);
}

const sendSchema = z.object({
  to_id: z.string().trim().min(1, '请选择收信人'),
  text: z.string().trim().min(1, '请填写私信内容').max(2000, '私信最多 2000 字'),
});

function messageOut(m) {
  return {
    id: m.id,
    from_id: m.from_id,
    to_id: m.to_id,
    text: m.text,
    read: Boolean(m.read),
    created_at: m.created_at,
  };
}

router.get('/unread', requireAuth, async (req, res, next) => {
  try {
    const unread = await Message.countDocuments({ to_id: uid(req), read: false });
    res.json({ code: 'OK', unread });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const me = uid(req);
    const docs = await Message.find({ $or: [{ from_id: me }, { to_id: me }] })
      .sort({ created_at: -1 })
      .lean();
    const threads = [];
    const seen = new Set();
    for (const m of docs) {
      const other = m.from_id === me ? m.to_id : m.from_id;
      if (seen.has(other)) continue;
      seen.add(other);
      const unread = docs.filter((x) => x.from_id === other && x.to_id === me && !x.read).length;
      threads.push({
        user_id: other,
        last: messageOut(m),
        unread,
      });
    }
    const users = await loadUsersByIds(threads.map((t) => t.user_id));
    res.json({
      code: 'OK',
      threads: threads.map((t) => ({
        ...t,
        user: users[t.user_id] || { id: t.user_id, username: '', display_name: '未知用户', merit_points: 0 },
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:userId', requireAuth, async (req, res, next) => {
  try {
    const me = uid(req);
    const other = await findUserById(req.params.userId);
    if (!other || other.status !== 'active') {
      return res.status(404).json({ code: 'NOT_FOUND', message: '对方账号不存在' });
    }
    const otherId = String(other.id || other._id);
    const docs = await Message.find({
      $or: [
        { from_id: me, to_id: otherId },
        { from_id: otherId, to_id: me },
      ],
    }).sort({ created_at: 1 }).lean();
    await Message.updateMany({ from_id: otherId, to_id: me, read: false }, { $set: { read: true } });
    res.json({
      code: 'OK',
      user: userPublic(other),
      messages: docs.map(messageOut),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = sendSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        code: 'BAD_INPUT',
        message: parsed.error.issues[0]?.message || '请填写私信内容',
      });
    }
    const me = uid(req);
    const other = await findUserById(parsed.data.to_id);
    if (!other || other.status !== 'active') {
      return res.status(404).json({ code: 'NOT_FOUND', message: '对方账号不存在' });
    }
    const otherId = String(other.id || other._id);
    if (otherId === me) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '不能给自己发私信' });
    }
    const doc = await Message.create({
      id: newMessageId(),
      from_id: me,
      to_id: otherId,
      text: parsed.data.text,
      read: false,
    });
    res.status(201).json({ code: 'OK', message: messageOut(doc), user: userPublic(other) });
  } catch (err) {
    next(err);
  }
});

export default router;
