import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { newUserId } from '../utils/ids.js';

const router = Router();

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, '用户名至少 2 字')
    .max(30, '用户名最多 30 字')
    .regex(/^[\w\u4e00-\u9fa5-]+$/, '用户名只能用中英文、数字、下划线、短横线'),
  email: z.union([z.string().trim().email('邮箱格式不对'), z.literal('')]).optional(),
  password: z.string().min(8, '密码至少 8 位').max(64, '密码最多 64 位'),
  display_name: z.string().trim().max(30).optional(),
});

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        code: 'BAD_INPUT',
        message: '填写的信息格式不对',
        details: parsed.error.flatten().fieldErrors,
      });
    }
    const { username, email, password, display_name } = parsed.data;
    const or = [{ username }];
    if (email) or.push({ email: email.toLowerCase() });
    const exists = await User.findOne({ $or: or });
    if (exists) {
      return res.status(409).json({
        code: 'DUPLICATE',
        message: exists.username === username ? '用户名已被占用' : '邮箱已被占用',
      });
    }
    const user = await User.create({
      id: newUserId(),
      username,
      email: email ? email.toLowerCase() : undefined,
      password_hash: await bcrypt.hash(password, 10),
      display_name: display_name || username,
      role: 'member',
    });
    res.status(201).json({ code: 'OK', token: signToken(user), user: user.toJSON() });
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  account: z.string().trim().min(1, '请输入用户名或邮箱'),
  password: z.string().min(1, '请输入密码'),
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '请输入账号和密码' });
    }
    const { account, password } = parsed.data;
    const user = await User.findOne({
      $or: [{ username: account }, { email: account.toLowerCase() }],
    }).select('+password_hash');
    if (!user || user.status !== 'active') {
      return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: '账号或密码不对' });
    }
    if (!(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: '账号或密码不对' });
    }
    res.json({ code: 'OK', token: signToken(user), user: user.toJSON() });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ code: 'OK', user: req.user.toJSON() });
});

export default router;
