// 浏览器上传的中文文件名是 UTF-8。multer 默认按 latin1 读，会变成 æ«æ 这类乱码。
export function decodeUploadName(name) {
  const raw = String(name || '');
  if (!raw) return '';
  for (const ch of raw) {
    if (ch.charCodeAt(0) > 255) return raw;
  }
  if (/[\u4e00-\u9fff]/.test(raw)) return raw;
  try {
    const decoded = Buffer.from(raw, 'latin1').toString('utf8');
    if (decoded && decoded !== raw && !decoded.includes('\uFFFD')) return decoded;
  } catch {
    // 保持原名
  }
  return raw;
}
