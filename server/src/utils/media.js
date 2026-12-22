import { z } from 'zod';

const RELATIVE = /^\/(uploads|hall)\/[A-Za-z0-9._\-\/]+$/;

export function isSafeMediaSrc(src) {
  const s = String(src || '').trim();
  if (!s || s.length > 500 || s.includes('..') || s.includes('\\')) return false;
  if (RELATIVE.test(s)) return true;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export const mediaItemSchema = z.object({
  type: z.enum(['photo', 'video']),
  src: z.string().trim().min(1, '请填写图片或视频地址').max(500),
  title: z.string().trim().max(80).optional().default(''),
  note: z.string().trim().max(300).optional().default(''),
  poster: z.string().trim().max(500).optional().default(''),
});

export function normalizeMediaList(list, expectedType) {
  if (list == null) return { items: [] };
  if (!Array.isArray(list)) return { error: '影像列表格式不对' };
  if (list.length > 20) return { error: '影像最多 20 条' };
  const items = [];
  for (const raw of list) {
    const parsed = mediaItemSchema.safeParse({
      ...raw,
      type: expectedType || raw?.type,
    });
    if (!parsed.success) return { error: '影像条目填写不完整' };
    const item = parsed.data;
    if (expectedType && item.type !== expectedType) {
      return { error: expectedType === 'photo' ? '这里只能放照片' : '这里只能放视频' };
    }
    if (!isSafeMediaSrc(item.src)) {
      return { error: '图片或视频地址只能填 http(s) 链接，或本站 /uploads、/hall 路径' };
    }
    if (item.poster && !isSafeMediaSrc(item.poster)) {
      return { error: '视频封面地址只能填 http(s) 链接，或本站 /uploads、/hall 路径' };
    }
    items.push({
      type: item.type,
      src: item.src.trim(),
      title: item.title || '',
      note: item.note || '',
      poster: item.poster || '',
    });
  }
  return { items };
}

export const eventItemSchema = z.object({
  year: z.string().trim().max(20).optional().default(''),
  title: z.string().trim().max(80).optional().default(''),
  detail: z.string().trim().max(500).optional().default(''),
});

export const newsItemSchema = z.object({
  date: z.string().trim().max(20).optional().default(''),
  tag: z.string().trim().max(20).optional().default(''),
  title: z.string().trim().max(80).optional().default(''),
  summary: z.string().trim().max(400).optional().default(''),
});

export function normalizeEvents(list) {
  if (list == null) return { items: [] };
  if (!Array.isArray(list) || list.length > 30) return { error: '大事记最多 30 条' };
  const items = [];
  for (const raw of list) {
    const parsed = eventItemSchema.safeParse(raw || {});
    if (!parsed.success) return { error: '大事记填写不完整' };
    const item = parsed.data;
    if (!item.year && !item.title && !item.detail) continue;
    items.push(item);
  }
  return { items };
}

export function normalizeNews(list) {
  if (list == null) return { items: [] };
  if (!Array.isArray(list) || list.length > 30) return { error: '新闻最多 30 条' };
  const items = [];
  for (const raw of list) {
    const parsed = newsItemSchema.safeParse(raw || {});
    if (!parsed.success) return { error: '新闻填写不完整' };
    const item = parsed.data;
    if (!item.date && !item.title && !item.summary) continue;
    items.push(item);
  }
  return { items };
}
