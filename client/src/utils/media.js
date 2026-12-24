import { hasRichContent, toRichHtml } from './richtext.js';

export function emptyMedia(type) {
  return { type, src: '', title: '', note: '', poster: '' };
}

export function decodeUploadName(name) {
  const raw = String(name || '');
  if (!raw) return '';
  for (const ch of raw) {
    if (ch.charCodeAt(0) > 255) return raw;
  }
  if (/[\u4e00-\u9fff]/.test(raw)) return raw;
  try {
    const bytes = Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (decoded && decoded !== raw) return decoded;
  } catch {
    // 保持原名
  }
  return raw;
}

export function filledMedia(list, type) {
  return (list || [])
    .map((item) => ({
      type: type || item.type,
      src: String(item.src || '').trim(),
      title: String(item.title || '').trim(),
      note: String(item.note || '').trim(),
      poster: String(item.poster || '').trim(),
    }))
    .filter((item) => item.src);
}

export function splitMedia(list) {
  const photos = [];
  const videos = [];
  (list || []).forEach((item) => {
    if (item.type === 'video') videos.push({ ...emptyMedia('video'), ...item });
    else photos.push({ ...emptyMedia('photo'), ...item, type: 'photo' });
  });
  return { photos, videos };
}

export function emptyRevisionFile() {
  return { title: '', pdf: '', filename: '' };
}

export function revisionFiles(item) {
  const files = [];
  const seen = new Set();
  const push = (file, keepEmpty) => {
    const pdf = String(file?.pdf || '').trim();
    const title = decodeUploadName(file?.title).trim();
    const filename = decodeUploadName(file?.filename).trim();
    if (pdf) {
      if (seen.has(pdf)) return;
      seen.add(pdf);
    } else if (!keepEmpty && !title && !filename) {
      return;
    }
    files.push({ title, pdf, filename });
  };
  if (Array.isArray(item?.files) && item.files.length) {
    item.files.forEach((file) => push(file, true));
  } else if (item?.pdf) {
    push({ title: '', pdf: item.pdf, filename: item.filename || '' }, false);
  }
  return files;
}

export function normalizeRevision(item) {
  return {
    edition: String(item?.edition || ''),
    year: String(item?.year || ''),
    editor: String(item?.editor || ''),
    note: toRichHtml(item?.note),
    files: revisionFiles(item).filter((file) => file.pdf || file.title || file.filename),
  };
}

export function filledRevisions(list) {
  return (list || [])
    .map((item) => {
      const files = revisionFiles(item).filter((file) => file.pdf);
      const first = files[0] || { pdf: '', filename: '' };
      return {
        edition: String(item.edition || '').trim(),
        year: String(item.year || '').trim(),
        editor: String(item.editor || '').trim(),
        note: toRichHtml(item.note),
        files,
        pdf: first.pdf,
        filename: first.filename,
      };
    })
    .filter((item) => item.edition || item.year || item.editor || hasRichContent(item.note) || item.files.length);
}

export function introParagraphs(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}
