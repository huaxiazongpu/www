import { User } from '../models/index.js';

export async function findUserById(id) {
  const key = String(id || '').trim();
  if (!key) return null;
  let user = await User.findOne({ id: key });
  if (!user && /^[0-9a-fA-F]{24}$/.test(key)) {
    user = await User.findById(key);
  }
  return user;
}

export function userPublic(u) {
  if (!u) return null;
  return {
    id: String(u.id || u._id),
    username: u.username,
    display_name: u.display_name || u.username,
    merit_points: u.merit_points || 0,
  };
}

export async function loadUsersByIds(ids) {
  const keys = [...new Set((ids || []).map((id) => String(id || '').trim()).filter(Boolean))];
  if (!keys.length) return {};
  const objectIds = keys.filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
  const users = await User.find({
    $or: [
      { id: { $in: keys } },
      ...(objectIds.length ? [{ _id: { $in: objectIds } }] : []),
    ],
  }).lean();
  const map = {};
  for (const u of users) {
    const pub = userPublic(u);
    map[pub.id] = pub;
    map[String(u._id)] = pub;
    if (u.id) map[u.id] = pub;
  }
  return map;
}
