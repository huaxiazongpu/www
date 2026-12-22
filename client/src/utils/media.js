export function emptyMedia(type) {
  return { type, src: '', title: '', note: '', poster: '' };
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

export function introParagraphs(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}
