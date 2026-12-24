import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { User } from '../models/User.js';

export function signToken(user) {
  // sub 用 u- 业务 ID；旧 token 里是 ObjectId，下面查找时做兼容
  return jwt.sign(
    { sub: user.id || user._id.toString(), username: user.username, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ code: 'NO_TOKEN', message: '请先登录' });
    const payload = jwt.verify(token, config.jwtSecret);
    // 新 token 的 sub 是 u-id；旧 token 可能是 Mongo ObjectId，两种都认，避免迁移后现有登录失效
    let user = await User.findOne({ id: payload.sub });
    if (!user && /^[0-9a-fA-F]{24}$/.test(payload.sub)) {
      user = await User.findById(payload.sub);
    }
    if (!user || user.status !== 'active') {
      return res.status(401).json({ code: 'USER_INVALID', message: '账号不可用，请重新登录' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return next();
    const payload = jwt.verify(token, config.jwtSecret);
    let user = await User.findOne({ id: payload.sub });
    if (!user && /^[0-9a-fA-F]{24}$/.test(payload.sub)) {
      user = await User.findById(payload.sub);
    }
    if (user && user.status === 'active') req.user = user;
  } catch {
    // 公开页带了过期 token 时仍按未登录处理
  }
  next();
}

// 预留：后续谱的发布、权限管理接口用
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ code: 'NO_TOKEN', message: '请先登录' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '权限不足' });
    }
    next();
  };
}
