const ALLOWED = new Set([
  'P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S',
  'H2', 'H3', 'H4', 'UL', 'OL', 'LI',
  'A', 'IMG', 'BLOCKQUOTE', 'SPAN', 'DIV',
  'FIGURE', 'FIGCAPTION',
]);
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'SVG', 'MATH']);
const COLOR_RE = /^(#([0-9a-f]{3}|[0-9a-f]{6})|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|[a-z]{3,20})$/i;
const ALIGN_RE = /^(left|center|right|justify)$/i;
const RELATIVE = /^\/(uploads|hall)\/[\p{L}\p{N}._\-\/]+$/u;

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function looksLikeHtml(text) {
  return /<\/?[a-z][\s\S]*>/i.test(String(text || ''));
}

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

function isSafeHref(href) {
  const s = String(href || '').trim();
  if (!s || s.length > 500 || s.includes('..') || s.includes('\\')) return false;
  if (s.startsWith('/') && !s.startsWith('//')) return /^\/[\p{L}\p{N}._\-\/#?=&%]+$/u.test(s);
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function sanitizeStyle(style) {
  const kept = [];
  for (const part of String(style || '').split(';')) {
    const idx = part.indexOf(':');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim().toLowerCase();
    const value = part.slice(idx + 1).trim();
    if (key === 'color' && COLOR_RE.test(value)) kept.push(`color: ${value}`);
    if (key === 'text-align' && ALIGN_RE.test(value)) kept.push(`text-align: ${value.toLowerCase()}`);
  }
  return kept.join('; ');
}

function sanitizeElement(el) {
  [...el.childNodes].forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) return;
    if (child.nodeType !== Node.ELEMENT_NODE) {
      child.remove();
      return;
    }
    if (!ALLOWED.has(child.tagName)) {
      if (DROP.has(child.tagName)) {
        child.remove();
        return;
      }
      const parent = child.parentNode;
      while (child.firstChild) parent.insertBefore(child.firstChild, child);
      child.remove();
      sanitizeElement(parent);
      return;
    }

    const href = child.getAttribute('href') || '';
    const src = child.getAttribute('src') || '';
    const alt = child.getAttribute('alt') || '';
    const title = child.getAttribute('title') || '';
    const style = child.getAttribute('style') || '';
    [...child.attributes].forEach((attr) => child.removeAttribute(attr.name));

    if (child.tagName === 'A') {
      if (isSafeHref(href)) {
        child.setAttribute('href', href.trim());
        child.setAttribute('rel', 'noopener noreferrer');
        if (/^https?:/i.test(href.trim())) child.setAttribute('target', '_blank');
      }
      if (title) child.setAttribute('title', title.slice(0, 80));
    }
    if (child.tagName === 'IMG') {
      if (!isSafeMediaSrc(src)) {
        child.remove();
        return;
      }
      child.setAttribute('src', src.trim());
      child.setAttribute('alt', alt.slice(0, 80));
      if (title) child.setAttribute('title', title.slice(0, 80));
    }
    if (['P', 'DIV', 'SPAN', 'H2', 'H3', 'H4', 'LI', 'BLOCKQUOTE', 'FIGURE'].includes(child.tagName)) {
      const safe = sanitizeStyle(style);
      if (safe) child.setAttribute('style', safe);
    }
    sanitizeElement(child);
  });
}

export function sanitizeRichHtml(html) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  sanitizeElement(doc.body);
  return doc.body.innerHTML;
}

export function toRichHtml(input) {
  const raw = String(input || '');
  if (!raw.trim()) return '';
  if (!looksLikeHtml(raw)) {
    return raw
      .split(/\n\s*\n/)
      .map((para) => {
        const inner = escapeHtml(para.trim()).replace(/\n/g, '<br>');
        return inner ? `<p>${inner}</p>` : '';
      })
      .filter(Boolean)
      .join('');
  }
  return sanitizeRichHtml(raw);
}

export function richPlainText(html) {
  const doc = new DOMParser().parseFromString(toRichHtml(html) || '', 'text/html');
  return String(doc.body.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

export function hasRichContent(html) {
  return !!richPlainText(html) || /<img\b/i.test(String(html || ''));
}

export function richExcerpt(html, max = 72) {
  const text = richPlainText(html);
  if (!text) return /<img\b/i.test(String(html || '')) ? '配图内容' : '';
  return text.length > max ? text.slice(0, max) + '…' : text;
}

export function firstRichImage(html) {
  const doc = new DOMParser().parseFromString(toRichHtml(html) || '', 'text/html');
  const img = doc.body.querySelector('img');
  return img ? img.getAttribute('src') || '' : '';
}
