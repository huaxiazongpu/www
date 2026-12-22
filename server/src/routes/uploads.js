import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireAuth } from '../middleware/auth.js';
import { surnameFolder } from '../utils/surnameFolder.js';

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

function folderOf(req) {
  return surnameFolder(req.query.surname || req.body?.surname || '');
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const folder = folderOf(req);
    if (!folder) {
      return cb(new Error('请先填写姓名或姓氏，图片会按姓存进 uploads 目录'));
    }
    const dir = path.join(uploadsDir, folder);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = IMAGE_TYPES[file.mimetype] || VIDEO_TYPES[file.mimetype] || '';
    cb(null, Date.now().toString(36) + '-' + crypto.randomBytes(6).toString('hex') + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 40 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (IMAGE_TYPES[file.mimetype] || VIDEO_TYPES[file.mimetype]) return cb(null, true);
    cb(new Error('只接受 jpg、png、webp、gif 图片，或 mp4、webm 视频'));
  },
});

const router = Router();

router.post('/', requireAuth, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const tooBig = err.code === 'LIMIT_FILE_SIZE';
      return res.status(400).json({
        code: 'BAD_INPUT',
        message: tooBig ? '文件太大，图片请小于 8MB，视频请小于 40MB' : (err.message || '上传失败'),
      });
    }
    if (!req.file) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '请选择要上传的图片或视频' });
    }
    const isImage = Boolean(IMAGE_TYPES[req.file.mimetype]);
    if (isImage && req.file.size > 8 * 1024 * 1024) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ code: 'BAD_INPUT', message: '图片请小于 8MB' });
    }
    const folder = path.basename(path.dirname(req.file.path));
    res.status(201).json({
      code: 'OK',
      url: '/uploads/' + folder + '/' + req.file.filename,
      kind: isImage ? 'photo' : 'video',
      name: req.file.originalname || req.file.filename,
      surname: folder,
    });
  });
});

export default router;
