import { z } from 'zod';
import { decodeUploadName } from './filename.js';
import { hasRichContent, normalizeRichHtml } from './richtext.js';

const RELATIVE = /^\/(uploads|hall)\/[\p{L}\p{N}._\-\/]+$/u;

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
  detail: z.string().max(20000).optional().default(''),
});

export const newsItemSchema = z.object({
  date: z.string().trim().max(20).optional().default(''),
  tag: z.string().trim().max(20).optional().default(''),
  title: z.string().trim().max(80).optional().default(''),
  summary: z.string().max(20000).optional().default(''),
});

export function normalizeEvents(list) {
  if (list == null) return { items: [] };
  if (!Array.isArray(list) || list.length > 30) return { error: '大事记最多 30 条' };
  const items = [];
  for (const raw of list) {
    const parsed = eventItemSchema.safeParse(raw || {});
    if (!parsed.success) return { error: '大事记填写不完整' };
    const detail = normalizeRichHtml(parsed.data.detail, '大事记详情');
    if (detail.error) return { error: detail.error };
    const item = { ...parsed.data, detail: detail.html };
    if (!item.year && !item.title && !hasRichContent(item.detail)) continue;
    items.push(item);
  }
  return { items };
}

export function revisionFilesOf(raw) {
  const files = [];
  const seen = new Set();
  const push = (item) => {
    const pdf = String(item?.pdf || '').trim().slice(0, 500);
    if (!pdf || seen.has(pdf)) return;
    seen.add(pdf);
    files.push({
      title: decodeUploadName(item?.title).trim().slice(0, 80),
      pdf,
      filename: decodeUploadName(item?.filename).trim().slice(0, 120),
    });
  };
  if (Array.isArray(raw?.files)) raw.files.forEach(push);
  if (!files.length) push({ pdf: raw?.pdf, filename: raw?.filename, title: '' });
  return files;
}

export function revisionPdfUrls(raw) {
  return revisionFilesOf(raw).map((file) => file.pdf);
}

export function normalizeRevisions(list) {
  if (list == null) return { items: [] };
  if (!Array.isArray(list) || list.length > 30) return { error: '修谱记录最多 30 条' };
  const items = [];
  for (const raw of list) {
    const edition = String(raw?.edition || '').trim().slice(0, 40);
    const year = String(raw?.year || '').trim().slice(0, 40);
    const editor = String(raw?.editor || '').trim().slice(0, 40);
    const noteNorm = normalizeRichHtml(raw?.note, '修谱说明');
    if (noteNorm.error) return { error: noteNorm.error };
    const note = noteNorm.html;
    const files = revisionFilesOf(raw);
    if (!edition && !year && !editor && !hasRichContent(note) && !files.length) continue;
    if (!edition) return { error: '修谱记录请填写第几修，例如「三修」' };
    if (files.length > 20) return { error: '每一修最多存 20 册谱书 PDF' };
    for (const file of files) {
      if (!isSafeMediaSrc(file.pdf)) {
        return { error: '谱书 PDF 地址只能填 http(s) 链接，或本站 /uploads、/hall 路径' };
      }
    }
    const first = files[0] || { pdf: '', filename: '' };
    items.push({
      edition,
      year,
      editor,
      note,
      files,
      pdf: first.pdf,
      filename: first.filename,
    });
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
    const summary = normalizeRichHtml(parsed.data.summary, '新闻正文');
    if (summary.error) return { error: summary.error };
    const item = { ...parsed.data, summary: summary.html };
    if (!item.date && !item.title && !hasRichContent(item.summary)) continue;
    items.push(item);
  }
  return { items };
}
