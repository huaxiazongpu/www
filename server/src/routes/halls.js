import { Router } from 'express';
import { z } from 'zod';
import { Hall, Genealogy } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { writeAudit } from '../utils/audit.js';
import { newHallId } from '../utils/ids.js';
import { normalizeMediaList, normalizeEvents, normalizeNews, normalizeRevisions, revisionPdfUrls } from '../utils/media.js';
import { awardMerit } from '../utils/merit.js';

const router = Router();

const hallFields = z.object({
  name: z.string().trim().min(1, '请填祠堂名称').max(80),
  hall_name: z.string().trim().max(40),
  place: z.string().trim().max(80),
  founded: z.string().trim().max(80),
  intro: z.string().max(8000),
  genealogy_id: z.string().trim().max(80),
  photos: z.array(z.any()).max(20),
  videos: z.array(z.any()).max(20),
  events: z.array(z.any()).max(30),
  news: z.array(z.any()).max(30),
  revisions: z.array(z.any()).max(30),
});
const createHallSchema = hallFields.partial({
  hall_name: true, place: true, founded: true, intro: true, genealogy_id: true,
  photos: true, videos: true, events: true, news: true, revisions: true,
});
const updateHallSchema = createHallSchema.partial();

function badInput(res, err) {
  return res.status(400).json({
    code: 'BAD_INPUT',
    message: '填写的信息格式不对',
    details: err.flatten?.().fieldErrors,
  });
}

function uid(req) {
  return String(req.user.id || req.user._id);
}

function canEditHall(user, hall) {
  return hall.owner_id && hall.owner_id === String(user.id || user._id);
}

async function applyHallMedia(data) {
  const out = { ...data };
  if (data.photos !== undefined) {
    const photos = normalizeMediaList(data.photos, 'photo');
    if (photos.error) return { error: photos.error };
    out.photos = photos.items;
  }
  if (data.videos !== undefined) {
    const videos = normalizeMediaList(data.videos, 'video');
    if (videos.error) return { error: videos.error };
    out.videos = videos.items;
  }
  if (data.events !== undefined) {
    const events = normalizeEvents(data.events);
    if (events.error) return { error: events.error };
    out.events = events.items;
  }
  if (data.news !== undefined) {
    const news = normalizeNews(data.news);
    if (news.error) return { error: news.error };
    out.news = news.items;
  }
  if (data.revisions !== undefined) {
    const revisions = normalizeRevisions(data.revisions);
    if (revisions.error) return { error: revisions.error };
    out.revisions = revisions.items;
  }
  if (data.genealogy_id) {
    const g = await Genealogy.findOne({ id: data.genealogy_id });
    if (!g) return { error: '关联的谱书不存在' };
  }
  return { data: out };
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const docs = await Hall.find({ owner_id: uid(req) }).sort({ updated_at: -1 }).lean();
    res.json({ code: 'OK', halls: docs });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = createHallSchema.safeParse(req.body);
    if (!parsed.success) return badInput(res, parsed.error);
    const applied = await applyHallMedia(parsed.data);
    if (applied.error) return res.status(400).json({ code: 'BAD_INPUT', message: applied.error });
    const id = newHallId();
    const doc = await Hall.create({
      ...applied.data,
      id,
      owner_id: uid(req),
      status: 'draft',
      visibility: 'private',
    });
    await writeAudit(req, 'hall.create', 'hall', id, null, doc.toObject());
    await awardMerit(uid(req), 'hall.create', id);
    for (const rev of doc.revisions || []) {
      for (const pdf of revisionPdfUrls(rev)) {
        await awardMerit(uid(req), 'hall.revision.pdf', id + ':' + pdf);
      }
    }
    res.status(201).json({ code: 'OK', hall: doc });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const hall = await Hall.findOne({ id: req.params.id });
    if (!hall) return res.status(404).json({ code: 'NOT_FOUND', message: '祠堂不存在' });
    if (!canEditHall(req.user, hall) && !(hall.status === 'published' && hall.visibility === 'public')) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这座祠堂' });
    }
    res.json({ code: 'OK', hall });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const hall = await Hall.findOne({ id: req.params.id });
    if (!hall) return res.status(404).json({ code: 'NOT_FOUND', message: '祠堂不存在' });
    if (!canEditHall(req.user, hall)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有建祠的人能改这座祠堂' });
    }
    const parsed = updateHallSchema.safeParse(req.body);
    if (!parsed.success) return badInput(res, parsed.error);
    const applied = await applyHallMedia(parsed.data);
    if (applied.error) return res.status(400).json({ code: 'BAD_INPUT', message: applied.error });
    const before = hall.toObject();
    Object.assign(hall, applied.data);
    hall.version_no = (hall.version_no || 1) + 1;
    await hall.save();
    await writeAudit(req, 'hall.update', 'hall', hall.id, before, hall.toObject());
    const oldPdfs = new Set((before.revisions || []).flatMap((r) => revisionPdfUrls(r)));
    for (const rev of hall.revisions || []) {
      for (const pdf of revisionPdfUrls(rev)) {
        if (!oldPdfs.has(pdf)) {
          await awardMerit(uid(req), 'hall.revision.pdf', hall.id + ':' + pdf);
        }
      }
    }
    res.json({ code: 'OK', hall });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/publish', requireAuth, async (req, res, next) => {
  try {
    const hall = await Hall.findOne({ id: req.params.id });
    if (!hall) return res.status(404).json({ code: 'NOT_FOUND', message: '祠堂不存在' });
    if (!canEditHall(req.user, hall)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有建祠的人能发布这座祠堂' });
    }
    const before = hall.toObject();
    hall.status = 'published';
    hall.visibility = 'public';
    hall.version_no = (hall.version_no || 1) + 1;
    await hall.save();
    await writeAudit(req, 'hall.publish', 'hall', hall.id, before, hall.toObject());
    await awardMerit(uid(req), 'hall.publish', hall.id);
    res.json({ code: 'OK', hall });
  } catch (err) {
    next(err);
  }
});

export default router;
