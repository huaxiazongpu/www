const RELATIVE = /^\/(uploads|hall)\/[\p{L}\p{N}._\-\/]+$/u;

const ALLOWED = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
  'h2', 'h3', 'h4', 'ul', 'ol', 'li',
  'a', 'img', 'blockquote', 'span', 'div',
  'figure', 'figcaption',
]);
const VOID = new Set(['br', 'img']);
const SKIP_INNER = new Set(['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'svg', 'math']);
const COLOR_RE = /^(#([0-9a-f]{3}|[0-9a-f]{6})|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|[a-z]{3,20})$/i;
const ALIGN_RE = /^(left|center|right|justify)$/i;

export const RICH_HTML_MAX = 20000;

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function decodeEntities(text) {
  return String(text || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return code > 0 && code < 65536 ? String.fromCharCode(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => {
      const code = parseInt(n, 16);
      return code > 0 && code < 65536 ? String.fromCharCode(code) : '';
    });
}

export function looksLikeHtml(text) {
  return /<\/?[a-z][\s\S]*>/i.test(String(text || ''));
}

export function richPlainText(html) {
  return decodeEntities(
    String(html || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h2|h3|h4|li|blockquote|figcaption)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function hasRichContent(html) {
  return !!richPlainText(html) || /<img\b/i.test(String(html || ''));
}

function isSafeMediaSrc(src) {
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

function parseAttrs(raw) {
  const attrs = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(raw))) {
    attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

function attrString(attrs) {
  return Object.entries(attrs)
    .map(([key, value]) => ` ${key}="${escapeHtml(value)}"`)
    .join('');
}

function safeAttrs(name, raw) {
  const src = parseAttrs(raw);
  const out = {};
  if (name === 'a') {
    if (isSafeHref(src.href)) {
      out.href = src.href.trim();
      out.rel = 'noopener noreferrer';
      if (/^https?:/i.test(out.href)) out.target = '_blank';
    }
    if (src.title) out.title = src.title.slice(0, 80);
  }
  if (name === 'img') {
    if (isSafeMediaSrc(src.src)) out.src = src.src.trim();
    out.alt = String(src.alt || '').slice(0, 80);
    if (src.title) out.title = src.title.slice(0, 80);
  }
  if (['p', 'div', 'span', 'h2', 'h3', 'h4', 'li', 'blockquote', 'figure'].includes(name) && src.style) {
    const style = sanitizeStyle(src.style);
    if (style) out.style = style;
  }
  return out;
}

function skipUntilClose(html, from, name) {
  const lower = html.toLowerCase();
  const needle = '</' + name;
  const at = lower.indexOf(needle, from);
  if (at < 0) return html.length;
  const gt = html.indexOf('>', at);
  return gt < 0 ? html.length : gt + 1;
}

export function sanitizeRichHtml(html) {
  const src = String(html || '');
  let out = '';
  let i = 0;
  const stack = [];

  while (i < src.length) {
    if (src[i] !== '<') {
      const next = src.indexOf('<', i);
      const text = next < 0 ? src.slice(i) : src.slice(i, next);
      out += escapeHtml(decodeEntities(text));
      i = next < 0 ? src.length : next;
      continue;
    }

    if (src.startsWith('<!--', i)) {
      const end = src.indexOf('-->', i + 4);
      i = end < 0 ? src.length : end + 3;
      continue;
    }

    const end = src.indexOf('>', i + 1);
    if (end < 0) {
      out += escapeHtml(src.slice(i));
      break;
    }

    const rawTag = src.slice(i + 1, end).trim();
    i = end + 1;
    if (!rawTag || rawTag.startsWith('!') || rawTag.startsWith('?')) continue;

    const closing = rawTag.startsWith('/');
    const inner = (closing ? rawTag.slice(1) : rawTag).trim();
    const name = inner.replace(/\/$/, '').trim().split(/\s+/)[0].toLowerCase();
    if (!name) continue;

    if (!ALLOWED.has(name)) {
      if (!closing && SKIP_INNER.has(name)) i = skipUntilClose(src, i, name);
      continue;
    }

    if (closing) {
      if (!stack.includes(name)) continue;
      while (stack.length) {
        const last = stack.pop();
        out += `</${last}>`;
        if (last === name) break;
      }
      continue;
    }

    const attrs = safeAttrs(name, inner.slice(name.length));
    if (name === 'img' && !attrs.src) continue;
    if (VOID.has(name)) {
      out += `<${name}${attrString(attrs)}>`;
      continue;
    }
    out += `<${name}${attrString(attrs)}>`;
    stack.push(name);
  }

  while (stack.length) out += `</${stack.pop()}>`;
  return out;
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

export function normalizeRichHtml(input, label) {
  const html = toRichHtml(input);
  if (html.length > RICH_HTML_MAX) {
    return { error: `${label}太长，请精简后再保存` };
  }
  return { html: hasRichContent(html) ? html : '' };
}
