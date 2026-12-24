import { Genealogy, Hall, MeritLog, Person, User } from '../models/index.js';
import { newMeritId } from './ids.js';
import { findUserById } from './users.js';
import { revisionPdfUrls } from './media.js';

export const MERIT_RULES = {
  'hall.create': { points: 20, note: '创建祠堂' },
  'genealogy.create': { points: 15, note: '创建谱书' },
  'person.create': { points: 5, note: '录入人物' },
  'hall.publish': { points: 10, note: '发布祠堂' },
  'genealogy.publish': { points: 8, note: '发布谱书' },
  'person.publish': { points: 5, note: '发布人物' },
  'hall.revision.pdf': { points: 10, note: '上传修谱档案' },
  'comment.create': { points: 2, note: '发表评论' },
};

export async function awardMerit(userId, action, refId, extraNote) {
  const rule = MERIT_RULES[action];
  const uid = String(userId || '').trim();
  const ref = String(refId || '').trim();
  if (!rule || !uid || !ref) return 0;
  try {
    await MeritLog.create({
      id: newMeritId(),
      user_id: uid,
      action,
      points: rule.points,
      ref_id: ref,
      note: extraNote || rule.note,
    });
  } catch (err) {
    if (err && err.code === 11000) return 0;
    console.error('[merit]', err);
    return 0;
  }
  const user = await findUserById(uid);
  if (user) {
    user.merit_points = (user.merit_points || 0) + rule.points;
    await user.save();
  } else {
    await User.updateOne({ id: uid }, { $inc: { merit_points: rule.points } });
  }
  return rule.points;
}

export async function backfillMerit() {
  const halls = await Hall.find({ owner_id: { $nin: ['', null] } }).select('id owner_id status revisions').lean();
  for (const h of halls) {
    await awardMerit(h.owner_id, 'hall.create', h.id);
    if (h.status === 'published') await awardMerit(h.owner_id, 'hall.publish', h.id);
    for (const rev of h.revisions || []) {
      for (const pdf of revisionPdfUrls(rev)) {
        await awardMerit(h.owner_id, 'hall.revision.pdf', h.id + ':' + pdf);
      }
    }
  }
  const genealogies = await Genealogy.find({ owner_id: { $nin: ['', null] } }).select('id owner_id status').lean();
  for (const g of genealogies) {
    await awardMerit(g.owner_id, 'genealogy.create', g.id);
    if (g.status === 'published') await awardMerit(g.owner_id, 'genealogy.publish', g.id);
  }
  const persons = await Person.find({ owner_id: { $nin: ['', null] } }).select('id owner_id status genealogy_id').lean();
  for (const p of persons) {
    await awardMerit(p.owner_id, 'person.create', p.id);
    if (!p.genealogy_id && p.status === 'published') {
      await awardMerit(p.owner_id, 'person.publish', p.id);
    }
  }
}
