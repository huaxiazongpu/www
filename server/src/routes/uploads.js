import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireAuth } from '../middleware/auth.js';
import { surnameFolder } from '../utils/surnameFolder.js';
import { decodeUploadName } from '../utils/filename.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = path.resolve(here, '../../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};
const VIDEO_TYPES = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};
const PDF_TYPES = {
  'application/pdf': '.pdf',
};

function extOf(file) {
  if (IMAGE_TYPES[file.mimetype]) return IMAGE_TYPES[file.mimetype];
  if (VIDEO_TYPES[file.mimetype]) return VIDEO_TYPES[file.mimetype];
  if (PDF_TYPES[file.mimetype]) return PDF_TYPES[file.mimetype];
  const name = String(file.originalname || '').toLowerCase();
  if (name.endsWith('.pdf')) return '.pdf';
  return '';
}

function kindOf(file) {
  if (IMAGE_TYPES[file.mimetype]) return 'photo';
  if (VIDEO_TYPES[file.mimetype]) return 'video';
  if (PDF_TYPES[file.mimetype] || String(file.originalname || '').toLowerCase().endsWith('.pdf')) return 'pdf';
  return '';
}

function folderOf(req) {
  return surnameFolder(req.query.surname || req.body?.surname || '');
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const folder = folderOf(req);
    if (!folder) {
      return cb(new Error('请先填写姓名或姓氏，文件会按姓存进 uploads 目录'));
    }
    const dir = path.join(uploadsDir, folder);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = extOf(file);
    cb(null, Date.now().toString(36) + '-' + crypto.randomBytes(6).toString('hex') + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 80 * 1024 * 1024, files: 1 },
  defParamCharset: 'utf8',
  fileFilter: (_req, file, cb) => {
    if (kindOf(file)) return cb(null, true);
    cb(new Error('只接受 jpg、png、webp、gif 图片，mp4、webm 视频，或 pdf 谱书'));
  },
});

const router = Router();

router.post('/', requireAuth, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const tooBig = err.code === 'LIMIT_FILE_SIZE';
      return res.status(400).json({
        code: 'BAD_INPUT',
        message: tooBig ? '文件太大，图片请小于 8MB，视频请小于 40MB，谱书 PDF 请小于 80MB' : (err.message || '上传失败'),
      });
    }
    if (!req.file) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '请选择要上传的图片、视频或 PDF' });
    }
    const kind = kindOf(req.file);
    if (kind === 'photo' && req.file.size > 8 * 1024 * 1024) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ code: 'BAD_INPUT', message: '图片请小于 8MB' });
    }
    if (kind === 'video' && req.file.size > 40 * 1024 * 1024) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ code: 'BAD_INPUT', message: '视频请小于 40MB' });
    }
    const folder = path.basename(path.dirname(req.file.path));
    res.status(201).json({
      code: 'OK',
      url: '/uploads/' + folder + '/' + req.file.filename,
      kind,
      name: decodeUploadName(req.file.originalname) || req.file.filename,
      surname: folder,
    });
  });
});

export default router;
