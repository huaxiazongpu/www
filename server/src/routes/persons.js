import { Router } from 'express';
import { z } from 'zod';
import { Person, Genealogy, Relation, Source, ClaimRequest, Comment } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import {
  canManage, canView, canEditPerson, canReachPerson, buildFatherMap,
  canEnterPerson, canDeletePerson, isPersonCreator, genealogyAccess,
} from '../utils/permissions.js';
import { writeAudit } from '../utils/audit.js';
import { newClaimId, newCommentId, newPersonId, newStandalonePersonId } from '../utils/ids.js';
import { wouldCycle, setFatherRelation, clearFatherRelation } from '../utils/relations.js';
import { normalizeMediaList } from '../utils/media.js';
import { composePersonName, applyPersonName } from '../utils/personName.js';
import { awardMerit } from '../utils/merit.js';

const router = Router();

const personFields = {
  branch: z.string().trim().max(80).optional(),
  surname: z.string().trim().max(20).optional(),
  given_name: z.string().trim().max(40).optional(),
  name: z.string().trim().min(1).max(60).optional(),
  alias: z.array(z.string().trim().max(40)).max(20).optional(),
  gender: z.enum(['male', 'female', 'unknown']).optional(),
  birth_year: z.number().int().min(-2000).max(2100).nullable().optional(),
  death_year: z.number().int().min(-2000).max(2100).nullable().optional(),
  native_place: z.string().trim().max(120).optional(),
  rank: z.string().trim().max(40).optional(),
  spouse: z.string().trim().max(80).optional(),
  bio: z.string().max(10000).optional(),
  memoir: z.string().max(10000).optional(),
  media: z.array(z.any()).max(20).optional(),
  kind: z.enum(['self', 'ancestor', 'relative']).optional(),
  visibility: z.enum(['public', 'registered', 'contacts', 'private']).optional(),
};

const updatePersonSchema = z.object(personFields);
const createPersonSchema = z.object({
  ...personFields,
  genealogy_id: z.string().trim().max(80).optional(),
}).refine((d) => d.given_name || d.name, { message: '请填名', path: ['given_name'] });
const attachSchema = z.object({
  genealogy_id: z.string().trim().min(1, '请选择谱书'),
});

const fatherSchema = z.object({
  father_id: z.string().trim().min(1, '请选择父亲'),
});

const commentSchema = z.object({
  text: z.string().trim().min(1, '请填写评论').max(2000),
  relation: z.string().trim().max(40).optional(),
  source: z.string().trim().max(80).optional(),
});

const childSchema = z.object({
  surname: z.string().trim().max(20).optional(),
  given_name: z.string().trim().max(40).optional(),
  name: z.string().trim().min(1).max(60).optional(),
  gender: z.enum(['male', 'female', 'unknown']).optional(),
  alias: z.array(z.string().trim().max(40)).max(20).optional(),
  birth_year: z.number().int().min(-2000).max(2100).nullable().optional(),
  death_year: z.number().int().min(-2000).max(2100).nullable().optional(),
  rank: z.string().trim().max(40).optional(),
  native_place: z.string().trim().max(120).optional(),
  spouse: z.string().trim().max(80).optional(),
  bio: z.string().max(10000).optional(),
}).refine((d) => d.given_name || d.name, { message: '请填名', path: ['given_name'] });

function uid(req) {
  return String(req.user.id || req.user._id);
}

function canEditStandalone(user, person) {
  if (!user || !person) return false;
  const me = String(user.id || user._id);
  if (String(person.owner_id || '') === me) return true;
  if (String(person.claimed_by || '') === me) return true;
  return (person.contributors || []).some((id) => String(id) === me);
}

function canViewStandalone(user, person) {
  if (canEditStandalone(user, person)) return true;
  return person.status === 'published' && person.visibility === 'public';
}

async function applyMedia(data) {
  const next = { ...data };
  if (next.media !== undefined) {
    const media = normalizeMediaList(next.media);
    if (media.error) return { error: media.error };
    next.media = media.items;
  }
  return { data: next };
}

async function loadContext(req, res) {
  const p = await Person.findOne({ id: req.params.id });
  if (!p) {
    res.status(404).json({ code: 'NOT_FOUND', message: '人物不存在' });
    return null;
  }
  if (!p.genealogy_id) {
    return { p, g: null, fatherMap: {}, standalone: true };
  }
  const g = await Genealogy.findOne({ id: p.genealogy_id });
  if (!g) {
    res.status(404).json({ code: 'NOT_FOUND', message: '人物所属谱书不存在' });
    return null;
  }
  const rels = await Relation.find({ genealogy_id: g.id }).lean();
  return { p, g, fatherMap: buildFatherMap(rels), standalone: false };
}

function requireGenealogy(ctx, res) {
  if (ctx.standalone || !ctx.g) {
    res.status(400).json({ code: 'BAD_INPUT', message: '这条人物还没有挂进谱书，先加入一部谱再挂亲属关系' });
    return false;
  }
  return true;
}

function canEditRelations(user, ctx) {
  if (ctx.standalone) return canEditStandalone(user, ctx.p);
  if (canEditPerson(user, ctx.g, ctx.p, ctx.fatherMap)) return true;
  return canReachPerson(user, ctx.g, ctx.p.id, ctx.fatherMap);
}

async function ensureContributor(g, userId) {
  if (!g || !userId) return;
  if ((g.contributors || []).includes(userId)) return;
  g.contributors = [...new Set([...(g.contributors || []), userId])];
  await g.save();
}

function commentOut(c) {
  return {
    id: c.id,
    person_id: c.person_id,
    author_id: c.author_id,
    author_name: c.author_name || '',
    relation: c.relation || '',
    text: c.text,
    source: c.source || '',
    created_at: c.created_at,
  };
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const me = uid(req);
    const myBooks = await Genealogy.find({
      $or: [{ owner_id: me }, { admins: me }, { contributors: me }],
    }).select('id').lean();
    const gids = myBooks.map((g) => g.id);
    const docs = await Person.find({
      $or: [
        { owner_id: me },
        { contributors: me },
        { claimed_by: me },
        ...(gids.length ? [{ genealogy_id: { $in: gids } }] : []),
      ],
    }).sort({ updated_at: -1 }).lean();
    res.json({ code: 'OK', persons: docs });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = createPersonSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        code: 'BAD_INPUT', message: '填写的信息格式不对', details: parsed.error.flatten().fieldErrors,
      });
    }
    const applied = await applyMedia(parsed.data);
    if (applied.error) return res.status(400).json({ code: 'BAD_INPUT', message: applied.error });
    const me = uid(req);
    let genealogyId = '';
    let id;
    if (applied.data.genealogy_id) {
      const g = await Genealogy.findOne({ id: applied.data.genealogy_id });
      if (!g) return res.status(400).json({ code: 'BAD_INPUT', message: '谱书不存在' });
      if (!canEnterPerson(req.user, g)) {
        return res.status(403).json({ code: 'FORBIDDEN', message: '只有本谱成员、主事人或管理员能把人物挂进去' });
      }
      genealogyId = g.id;
      id = await newPersonId(g.id);
    } else {
      id = newStandalonePersonId();
    }
    const { genealogy_id: _gid, ...rest } = applied.data;
    const fallbackSurname = genealogyId
      ? ((await Genealogy.findOne({ id: genealogyId }).select('surname_name').lean())?.surname_name || '')
      : '';
    const named = composePersonName(rest, fallbackSurname);
    if (!named) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '请填姓和名' });
    }
    Object.assign(rest, named);
    const doc = await Person.create({
      ...rest,
      gender: rest.gender || 'unknown',
      kind: rest.kind || 'relative',
      id,
      genealogy_id: genealogyId,
      owner_id: me,
      status: 'draft',
      visibility: rest.visibility || 'private',
      contributors: [me],
    });
    if (genealogyId) {
      const g = await Genealogy.findOne({ id: genealogyId });
      await ensureContributor(g, me);
    }
    await writeAudit(req, 'person.create', 'person', id, null, doc.toObject());
    await awardMerit(me, 'person.create', id);
    res.status(201).json({ code: 'OK', person: doc });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p, g, standalone } = ctx;
    if (standalone) {
      if (!canViewStandalone(req.user, p)) {
        return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这条人物' });
      }
    } else if (!canView(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这条人物' });
    }
    const sources = await Source.find({ person_id: p.id }).lean();
    const relations = await Relation.find({ $or: [{ from: p.id }, { to: p.id }] }).lean();
    const comments = await Comment.find({ person_id: p.id }).sort({ created_at: -1 }).lean();
    const canEdit = standalone
      ? canEditStandalone(req.user, p)
      : canEditPerson(req.user, g, p, ctx.fatherMap);
    const canDelete = standalone
      ? canEditStandalone(req.user, p)
      : canDeletePerson(req.user, g, p, ctx.fatherMap);
    res.json({
      code: 'OK',
      person: p,
      sources,
      relations,
      comments: comments.map(commentOut),
      can_edit: canEdit,
      can_delete: canDelete,
      can_edit_relations: canEditRelations(req.user, ctx),
      permissions: g ? genealogyAccess(req.user, g) : null,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p, g, fatherMap, standalone } = ctx;
    if (standalone) {
      if (!canEditStandalone(req.user, p)) {
        return res.status(403).json({ code: 'FORBIDDEN', message: '无权修改这条人物' });
      }
    } else if (!canEditPerson(req.user, g, p, fatherMap)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权修改这条人物（不在你管辖的分支内）' });
    }
    const parsed = updatePersonSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        code: 'BAD_INPUT', message: '填写的信息格式不对', details: parsed.error.flatten().fieldErrors,
      });
    }
    const applied = await applyMedia(parsed.data);
    if (applied.error) return res.status(400).json({ code: 'BAD_INPUT', message: applied.error });
    const before = p.toObject();
    Object.assign(p, applied.data);
    const fallbackSurname = (g && g.surname_name) || p.surname || '';
    if (!applyPersonName(p, applied.data, fallbackSurname)) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '请填姓和名' });
    }
    p.version = (p.version || 1) + 1;
    await p.save();
    await writeAudit(req, 'person.update', 'person', p.id, before, p.toObject());
    res.json({ code: 'OK', person: p });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p, g, fatherMap, standalone } = ctx;
    if (standalone) {
      if (!canEditStandalone(req.user, p)) {
        return res.status(403).json({ code: 'FORBIDDEN', message: '无权删除这条人物' });
      }
    } else if (!canDeletePerson(req.user, g, p, fatherMap)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权删除这条人物' });
    }
    const before = p.toObject();
    const rels = await Relation.find({ $or: [{ from: p.id }, { to: p.id }] }).lean();
    await Relation.deleteMany({ $or: [{ from: p.id }, { to: p.id }] });
    await Source.deleteMany({ person_id: p.id });
    await Comment.deleteMany({ person_id: p.id });
    await p.deleteOne();
    await writeAudit(req, 'person.delete', 'person', p.id, before, {
      deleted: true, relations: rels,
    });
    res.json({ code: 'OK', deleted: p.id, relations_removed: rels.length });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/publish', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p, standalone } = ctx;
    if (!standalone) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '已挂谱的人物随谱书一起发布' });
    }
    if (!canEditStandalone(req.user, p)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权发布这条人物' });
    }
    const before = p.toObject();
    p.status = 'published';
    p.visibility = 'public';
    p.version = (p.version || 1) + 1;
    await p.save();
    await writeAudit(req, 'person.publish', 'person', p.id, before, p.toObject());
    await awardMerit(uid(req), 'person.publish', p.id);
    res.json({ code: 'OK', person: p });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/genealogy', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p } = ctx;
    if (!canEditStandalone(req.user, p) && !(ctx.g && canManage(req.user, ctx.g))) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权把这条人物挂进谱书' });
    }
    const parsed = attachSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '请选择谱书' });
    }
    const g = await Genealogy.findOne({ id: parsed.data.genealogy_id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canEnterPerson(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有本谱成员、主事人或管理员能把人物挂进去' });
    }
    if (p.genealogy_id && p.genealogy_id !== g.id) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '这条人物已经挂在另一部谱里' });
    }
    const before = p.toObject();
    p.genealogy_id = g.id;
    if (g.status === 'published' && g.visibility === 'public') {
      p.status = 'published';
      p.visibility = 'public';
    }
    await p.save();
    await ensureContributor(g, uid(req));
    await Relation.updateMany(
      { $or: [{ from: p.id }, { to: p.id }] },
      { $set: { genealogy_id: g.id } }
    );
    await writeAudit(req, 'person.attach', 'person', p.id, before, p.toObject());
    res.json({ code: 'OK', person: p, genealogy: { id: g.id, name: g.name } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/father', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p, g, fatherMap, standalone } = ctx;
    if (!canEditRelations(req.user, ctx)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权改动这条人物的亲属关系' });
    }
    const parsed = fatherSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '请选择父亲' });
    }
    const fatherId = parsed.data.father_id;
    if (fatherId === p.id) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '不能给自己当父亲' });
    }
    const father = await Person.findOne({ id: fatherId });
    if (!father) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '父亲不存在' });
    }
    if (String(father.genealogy_id || '') !== String(p.genealogy_id || '')) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '两人还不在同一部谱里，先挂到同一部谱再连父子' });
    }
    if (!standalone && !canManage(req.user, g) && !isPersonCreator(req.user, p)
      && String(p.claimed_by || '') !== uid(req)
      && !canReachPerson(req.user, g, fatherId, fatherMap)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '这位父亲不在你管辖的分支内' });
    }
    if (standalone && !canViewStandalone(req.user, father) && String(father.owner_id || '') !== uid(req)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权把这位人物设为父亲' });
    }
    if (await wouldCycle(p.genealogy_id || '', p.id, fatherId)) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '这样会形成父子环，已拒绝' });
    }
    const before = await setFatherRelation(p.genealogy_id || '', p.id, fatherId);
    await writeAudit(req, 'person.set_father', 'person', p.id, before, { father_id: fatherId });
    res.json({ code: 'OK', father_id: fatherId, father_name: father.name, father_given_name: father.given_name || '' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/father', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p } = ctx;
    if (!canEditRelations(req.user, ctx)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权改动这条人物的亲属关系' });
    }
    const before = await clearFatherRelation(p.genealogy_id || '', p.id);
    await writeAudit(req, 'person.clear_father', 'person', p.id, before, null);
    res.json({ code: 'OK', cleared: before.length });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/children', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p, g, standalone } = ctx;
    if (!canEditRelations(req.user, ctx)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权在这条人物下添加子女' });
    }
    const parsed = childSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        code: 'BAD_INPUT', message: '填写的信息格式不对', details: parsed.error.flatten().fieldErrors,
      });
    }
    const named = composePersonName(parsed.data, p.surname || (g && g.surname_name) || '');
    if (!named) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '请填姓和名' });
    }
    const id = standalone ? newStandalonePersonId() : await newPersonId(g.id);
    const child = await Person.create({
      ...parsed.data,
      ...named,
      gender: parsed.data.gender || 'unknown',
      kind: 'relative',
      id,
      genealogy_id: standalone ? '' : g.id,
      owner_id: uid(req),
      branch: p.branch || '',
      status: 'draft',
      visibility: 'private',
      contributors: [uid(req)],
    });
    if (!standalone) await ensureContributor(g, uid(req));
    await setFatherRelation(p.genealogy_id || '', child.id, p.id);
    await writeAudit(req, 'person.add_child', 'person', p.id, null, {
      child_id: child.id, child: child.toObject(),
    });
    await awardMerit(uid(req), 'person.create', child.id);
    res.status(201).json({ code: 'OK', person: child, father_id: p.id });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p, g, standalone } = ctx;
    if (standalone) {
      if (!canViewStandalone(req.user, p)) {
        return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这条人物' });
      }
    } else if (!canView(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这条人物' });
    }
    const comments = await Comment.find({ person_id: p.id }).sort({ created_at: -1 }).lean();
    res.json({ code: 'OK', comments: comments.map(commentOut) });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p, g, standalone } = ctx;
    if (standalone) {
      if (!canViewStandalone(req.user, p)) {
        return res.status(403).json({ code: 'FORBIDDEN', message: '无权评论这条人物' });
      }
    } else if (!canView(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权评论这条人物' });
    }
    const parsed = commentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        code: 'BAD_INPUT', message: '请填写评论', details: parsed.error.flatten().fieldErrors,
      });
    }
    const doc = await Comment.create({
      id: newCommentId(),
      person_id: p.id,
      author_id: uid(req),
      author_name: req.user.display_name || req.user.username,
      relation: parsed.data.relation || '',
      text: parsed.data.text,
      source: parsed.data.source || '',
    });
    await writeAudit(req, 'comment.create', 'comment', doc.id, null, doc.toObject());
    await awardMerit(uid(req), 'comment.create', doc.id);
    res.status(201).json({ code: 'OK', comment: commentOut(doc) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/comments/:cid', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    const { p, g, fatherMap, standalone } = ctx;
    const comment = await Comment.findOne({ id: req.params.cid, person_id: p.id });
    if (!comment) return res.status(404).json({ code: 'NOT_FOUND', message: '评论不存在' });
    const me = uid(req);
    const canEdit = standalone
      ? canEditStandalone(req.user, p)
      : canEditPerson(req.user, g, p, fatherMap);
    if (String(comment.author_id) !== me && !canEdit) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权删除这条评论' });
    }
    const before = comment.toObject();
    await comment.deleteOne();
    await writeAudit(req, 'comment.delete', 'comment', comment.id, before, { deleted: true });
    res.json({ code: 'OK', deleted: comment.id });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/claim', requireAuth, async (req, res, next) => {
  try {
    const ctx = await loadContext(req, res);
    if (!ctx) return;
    if (!requireGenealogy(ctx, res)) return;
    const { p, g } = ctx;
    const me = uid(req);
    if (p.claimed_by) {
      return res.status(409).json({ code: 'CLAIMED', message: '这条人物已被认领' });
    }
    const dup = await ClaimRequest.findOne({
      genealogy_id: g.id, type: 'bind', person_id: p.id, target_user_id: me, status: 'pending',
    });
    if (dup) return res.status(409).json({ code: 'DUPLICATE', message: '你已经申请认领过这条人物了' });
    const claim = await ClaimRequest.create({
      id: newClaimId(),
      genealogy_id: g.id,
      type: 'bind',
      person_id: p.id,
      applicant_id: me,
      applicant_name: req.user.display_name || req.user.username,
      target_user_id: me,
      target_user_name: req.user.display_name || req.user.username,
      direction: 'apply',
      note: String(req.body?.note || '').trim().slice(0, 300),
    });
    await writeAudit(req, 'claim.create', 'claim', claim.id, null, claim.toObject());
    res.status(201).json({ code: 'OK', claim, message: '认领申请已提交，等谱管理员同意' });
  } catch (err) {
    next(err);
  }
});

export default router;
