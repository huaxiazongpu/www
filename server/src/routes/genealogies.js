import { Router } from 'express';
import { z } from 'zod';
import { Genealogy, Person, Relation, User, Hall } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import {
  canManage, canView, canGrant, isBranchAdmin, buildFatherMap, canReachPerson,
  canEnterPerson, canEditPerson, genealogyAccess, isContributor,
} from '../utils/permissions.js';
import { writeAudit } from '../utils/audit.js';
import { newGenealogyId, newPersonId } from '../utils/ids.js';
import { resolveSurname } from '../utils/surname.js';
import { composePersonName } from '../utils/personName.js';
import { setFatherRelation, wouldCycle } from '../utils/relations.js';
import { normalizeMediaList } from '../utils/media.js';
import { awardMerit } from '../utils/merit.js';

const router = Router();

const visibilityEnum = z.enum(['public', 'registered', 'contacts', 'private']);

const genealogyFields = z.object({
  surname_id: z.string().trim().min(1, '请填姓氏').max(40),
  surname: z.string().trim().min(1, '请填姓氏').max(40),
  name: z.string().trim().min(1, '请填谱名').max(100),
  branch: z.string().trim().max(80),
  place: z.string().trim().max(80),
  version: z.string().trim().max(80),
  editor: z.string().trim().max(80),
  era: z.string().trim().max(80),
  source_type: z.string().trim().max(80),
  description: z.string().max(5000),
  hall_id: z.string().trim().max(80),
  visibility: visibilityEnum,
});
const genealogyInput = genealogyFields.partial({
  surname_id: true, surname: true,
  branch: true, place: true, version: true, editor: true, era: true,
  source_type: true, description: true, hall_id: true, visibility: true,
});
const createGenealogySchema = genealogyInput.refine(
  (d) => d.surname_id || d.surname,
  { message: '请填姓氏', path: ['surname'] }
);
const updateGenealogySchema = genealogyInput.partial();

const personFields = z.object({
  branch: z.string().trim().max(80),
  surname: z.string().trim().max(20),
  given_name: z.string().trim().max(40),
  name: z.string().trim().min(1, '请填名').max(60),
  alias: z.array(z.string().trim().max(40)).max(20),
  gender: z.enum(['male', 'female', 'unknown']),
  birth_year: z.number().int().min(-2000).max(2100).nullable(),
  death_year: z.number().int().min(-2000).max(2100).nullable(),
  native_place: z.string().trim().max(120),
  rank: z.string().trim().max(40),
  spouse: z.string().trim().max(80),
  bio: z.string().max(10000),
  memoir: z.string().max(10000),
  media: z.array(z.any()).max(20),
  visibility: visibilityEnum,
  kind: z.enum(['self', 'ancestor', 'relative']),
  father_id: z.string().trim().min(1).max(80),
});
const createPersonInput = personFields.partial({
  branch: true, surname: true, given_name: true, name: true, alias: true, gender: true, birth_year: true, death_year: true,
  native_place: true, rank: true, spouse: true, bio: true, memoir: true, media: true, visibility: true,
  kind: true, father_id: true,
});
const createPersonSchema = createPersonInput.refine((d) => d.given_name || d.name, { message: '请填名', path: ['given_name'] });
const updatePersonSchema = createPersonInput.partial();

function badInput(res, err) {
  return res.status(400).json({
    code: 'BAD_INPUT',
    message: '填写的信息格式不对',
    details: err.flatten().fieldErrors,
  });
}

// ---------- 谱书 ----------

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const uid = String(req.user.id || req.user._id);
    const docs = await Genealogy.find({
      $or: [
        { owner_id: uid },
        { contributors: uid },
        { admins: uid },
        { 'branch_admins.user_id': uid },
      ],
    })
      .sort({ updated_at: -1 })
      .lean();
    const list = await Promise.all(
      docs.map(async (g) => ({
        ...g,
        person_count: await Person.countDocuments({ genealogy_id: g.id }),
      }))
    );
    res.json({ code: 'OK', genealogies: list });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = createGenealogySchema.safeParse(req.body);
    if (!parsed.success) return badInput(res, parsed.error);
    const surname = await resolveSurname(parsed.data.surname || parsed.data.surname_id);
    if (!surname) {
      return res.status(400).json({ code: 'BAD_INPUT', message: '请填写汉字姓氏，例如「李」' });
    }
    if (parsed.data.hall_id) {
      const hall = await Hall.findOne({ id: parsed.data.hall_id });
      if (!hall) return res.status(400).json({ code: 'BAD_INPUT', message: '关联的祠堂不存在' });
    }
    const id = newGenealogyId();
    const { surname: _surnameName, surname_id: _surnameId, ...rest } = parsed.data;
    const doc = await Genealogy.create({
      ...rest,
      surname_id: surname.id,
      surname_name: surname.name,
      id,
      owner_id: String(req.user.id || req.user._id),
      status: 'draft',
      visibility: parsed.data.visibility || 'private',
      contributors: [String(req.user.id || req.user._id)],
    });
    await writeAudit(req, 'genealogy.create', 'genealogy', id, null, doc.toObject());
    await awardMerit(String(req.user.id || req.user._id), 'genealogy.create', id);
    res.status(201).json({ code: 'OK', genealogy: doc });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canView(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这部谱' });
    }
    const genealogy = g.toObject();
    genealogy.permissions = genealogyAccess(req.user, g);
    res.json({ code: 'OK', genealogy });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canManage(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有主事人能改这部谱' });
    }
    const parsed = updateGenealogySchema.safeParse(req.body);
    if (!parsed.success) return badInput(res, parsed.error);
    const before = g.toObject();
    const { surname, surname_id, ...rest } = parsed.data;
    if (rest.hall_id) {
      const hall = await Hall.findOne({ id: rest.hall_id });
      if (!hall) return res.status(400).json({ code: 'BAD_INPUT', message: '关联的祠堂不存在' });
    }
    if (surname || surname_id) {
      const resolved = await resolveSurname(surname || surname_id);
      if (!resolved) {
        return res.status(400).json({ code: 'BAD_INPUT', message: '请填写汉字姓氏，例如「李」' });
      }
      g.surname_id = resolved.id;
      g.surname_name = resolved.name;
    }
    Object.assign(g, rest);
    g.version_no = (g.version_no || 1) + 1;
    await g.save();
    await writeAudit(req, 'genealogy.update', 'genealogy', g.id, before, g.toObject());
    res.json({ code: 'OK', genealogy: g });
  } catch (err) {
    next(err);
  }
});

// 发布：谱书及其下所有人物一起转 published/public；旧版本保留在审计日志里
router.post('/:id/publish', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canManage(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有主事人能发布这部谱' });
    }
    const before = {
      genealogy: g.toObject(),
      persons: await Person.find({ genealogy_id: g.id }).lean(),
    };
    g.status = 'published';
    g.visibility = 'public';
    g.version_no = (g.version_no || 1) + 1;
    await g.save();
    await Person.updateMany(
      { genealogy_id: g.id },
      { $set: { status: 'published', visibility: 'public' } }
    );
    await writeAudit(req, 'genealogy.publish', 'genealogy', g.id, before, {
      genealogy: g.toObject(),
      persons: await Person.find({ genealogy_id: g.id }).lean(),
    });
    await awardMerit(String(req.user.id || req.user._id), 'genealogy.publish', g.id);
    res.json({ code: 'OK', genealogy: g });
  } catch (err) {
    next(err);
  }
});

// ---------- 管理员与分支管理员 ----------

// 列出本谱的管理员（谱管理员 + 分支管理员），带用户名/人物名，便于前端展示
router.get('/:id/admins', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canManage(req.user, g) && !isBranchAdmin(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这部谱的权限设置' });
    }
    const ids = [
      g.owner_id,
      ...(g.admins || []),
      ...(g.branch_admins || []).map((b) => b.user_id),
    ].filter(Boolean);
    const users = ids.length
      ? await User.find({ id: { $in: ids } }).select('id username display_name role').lean()
      : [];
    const nameOf = (id) => {
      const u = users.find((x) => String(x.id) === String(id));
      return u ? (u.display_name || u.username) : String(id);
    };
    const personIds = (g.branch_admins || []).map((b) => b.root_person_id);
    const roots = personIds.length
      ? await Person.find({ id: { $in: personIds } }).select('id name given_name').lean()
      : [];
    const rootNameOf = (id) => {
      const p = roots.find((x) => x.id === id);
      return (p && (p.given_name || p.name)) || id;
    };
    res.json({
      code: 'OK',
      owner: { id: g.owner_id, name: nameOf(g.owner_id) },
      admins: (g.admins || []).map((id) => ({ user_id: id, name: nameOf(id) })),
      branch_admins: (g.branch_admins || []).map((b) => ({
        user_id: b.user_id,
        name: nameOf(b.user_id),
        root_person_id: b.root_person_id,
        root_name: rootNameOf(b.root_person_id),
        note: b.note,
      })),
    });
  } catch (err) {
    next(err);
  }
});

const adminBody = z.object({ user_id: z.string().trim().min(1, '请选择用户') });

router.post('/:id/admins', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canGrant(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有主事人能添加管理员' });
    }
    const parsed = adminBody.safeParse(req.body);
    if (!parsed.success) return badInput(res, parsed.error);
    const { user_id } = parsed.data;
    const target = await User.findOne({ id: user_id });
    if (!target || target.status !== 'active') {
      return res.status(400).json({ code: 'BAD_INPUT', message: '用户不存在或不可用' });
    }
    const before = g.toObject();
    g.admins = [...new Set([...(g.admins || []), String(target.id)])];
    await g.save();
    await writeAudit(req, 'genealogy.add_admin', 'genealogy', g.id, before, g.toObject());
    res.json({ code: 'OK', admins: g.admins });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/admins/:userId', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canGrant(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有主事人能移除管理员' });
    }
    const before = g.toObject();
    g.admins = (g.admins || []).filter((id) => id !== req.params.userId);
    await g.save();
    await writeAudit(req, 'genealogy.remove_admin', 'genealogy', g.id, before, g.toObject());
    res.json({ code: 'OK', admins: g.admins });
  } catch (err) {
    next(err);
  }
});

// 添加分支管理员：绑定到某个人物为根，管辖其本人及后代
router.post('/:id/branch-admins', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canGrant(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有主事人能设置分支管理员' });
    }
    const parsed = z.object({
      user_id: z.string().trim().min(1),
      root_person_id: z.string().trim().min(1, '请选择管辖的起始人物'),
      note: z.string().trim().max(120).optional().default(''),
    }).safeParse(req.body);
    if (!parsed.success) return badInput(res, parsed.error);
    const { user_id, root_person_id, note } = parsed.data;
    const target = await User.findOne({ id: user_id });
    if (!target || target.status !== 'active') {
      return res.status(400).json({ code: 'BAD_INPUT', message: '用户不存在或不可用' });
    }
    const root = await Person.findOne({ id: root_person_id, genealogy_id: g.id });
    if (!root) return res.status(400).json({ code: 'BAD_INPUT', message: '起始人物不在同一部谱里' });
    const before = g.toObject();
    const uidFinal = String(target.id);
    g.branch_admins = (g.branch_admins || []).filter((b) => b.user_id !== uidFinal);
    g.branch_admins.push({ user_id: uidFinal, root_person_id, note });
    await g.save();
    await writeAudit(req, 'genealogy.add_branch_admin', 'genealogy', g.id, before, g.toObject());
    res.json({ code: 'OK', branch_admins: g.branch_admins });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/branch-admins/:userId', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canGrant(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有主事人能移除分支管理员' });
    }
    const before = g.toObject();
    g.branch_admins = (g.branch_admins || []).filter((b) => b.user_id !== req.params.userId);
    await g.save();
    await writeAudit(req, 'genealogy.remove_branch_admin', 'genealogy', g.id, before, g.toObject());
    res.json({ code: 'OK', branch_admins: g.branch_admins });
  } catch (err) {
    next(err);
  }
});

// ---------- 人物 ----------

// 查人找人：只在同一部谱内搜，支持粘贴完整 PID 或 PID 片段，也支持姓名/字号。
// 分支管理员只搜自己辖区内的人，避免借搜索挂到辖区外。
router.get('/:id/persons/search', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canView(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这部谱' });
    }
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ code: 'OK', persons: [], total: 0, exact: false });

    let scopedIds = null;
    if (isBranchAdmin(req.user, g) && !canManage(req.user, g)) {
      const all = await Person.find({ genealogy_id: g.id }).select('id').lean();
      const rels = await Relation.find({ genealogy_id: g.id, type: 'father' }).lean();
      const fatherMap = buildFatherMap(rels);
      scopedIds = new Set(
        all.filter((p) => canReachPerson(req.user, g, p.id, fatherMap)).map((p) => p.id)
      );
      if (!scopedIds.size) return res.json({ code: 'OK', persons: [], total: 0, exact: false });
    }

    const fields = 'id genealogy_id surname given_name name alias gender birth_year death_year native_place rank branch';
    const out = (p) => ({
      id: p.id,
      genealogy_id: p.genealogy_id,
      surname: p.surname || '',
      given_name: p.given_name || '',
      name: p.name,
      alias: p.alias || [],
      years: [p.birth_year, p.death_year].filter((x) => x != null).join('—') || '',
      native_place: p.native_place || '',
      rank: p.rank || '',
      branch: p.branch || '',
    });

    const list = [];
    if (!scopedIds || scopedIds.has(q)) {
      const exactDoc = await Person.findOne({ genealogy_id: g.id, id: q }).select(fields).lean();
      if (exactDoc) list.push(out(exactDoc));
    }

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'i');
    const or = [
      { id: re },
      { name: re },
      { surname: re },
      { given_name: re },
      { alias: re },
      { rank: re },
      { native_place: re },
      { branch: re },
    ];
    if (/^\d{3,4}$/.test(q)) {
      const year = Number(q);
      or.push({ birth_year: year }, { death_year: year });
    }
    const filter = {
      genealogy_id: g.id,
      id: { $ne: q },
      $or: or,
    };
    if (scopedIds) filter.id = { $in: [...scopedIds], $ne: q };

    const rest = await Person.find(filter).select(fields).sort({ created_at: 1 }).limit(40).lean();
    list.push(...rest.map(out));
    res.json({ code: 'OK', persons: list, total: list.length, exact: list.some((p) => p.id === q) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/persons', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canView(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这部谱' });
    }
    const persons = await Person.find({ genealogy_id: g.id }).sort({ created_at: 1 }).lean();
    const rels = await Relation.find({ genealogy_id: g.id, type: 'father' }).lean();
    const fatherMap = buildFatherMap(rels);
    res.json({
      code: 'OK',
      persons: persons.map((p) => ({
        ...p,
        can_edit: canEditPerson(req.user, g, p, fatherMap),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/persons', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canEnterPerson(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只有本谱成员、主事人或管理员能录入人物' });
    }
    const parsed = createPersonSchema.safeParse(req.body);
    if (!parsed.success) return badInput(res, parsed.error);
    const { father_id: fatherId, ...personData } = parsed.data;
    const named = composePersonName(personData, g.surname_name || '');
    if (!named) return res.status(400).json({ code: 'BAD_INPUT', message: '请填姓和名' });
    Object.assign(personData, named);
    if (personData.media !== undefined) {
      const media = normalizeMediaList(personData.media);
      if (media.error) return res.status(400).json({ code: 'BAD_INPUT', message: media.error });
      personData.media = media.items;
    }
    if (fatherId) {
      const father = await Person.findOne({ id: fatherId, genealogy_id: g.id });
      if (!father) {
        return res.status(400).json({ code: 'BAD_INPUT', message: '父亲不在同一部谱里' });
      }
      if (!canManage(req.user, g) && isBranchAdmin(req.user, g) && !isContributor(req.user, g)) {
        const rels = await Relation.find({ genealogy_id: g.id }).lean();
        if (!canReachPerson(req.user, g, fatherId, buildFatherMap(rels))) {
          return res.status(403).json({ code: 'FORBIDDEN', message: '这位父亲不在你管辖的分支内' });
        }
      }
    }
    const id = await newPersonId(g.id);
    const doc = await Person.create({
      ...personData,
      id,
      genealogy_id: g.id,
      owner_id: String(req.user.id || req.user._id),
      kind: personData.kind || 'relative',
      status: 'draft',
      visibility: parsed.data.visibility || 'private',
      contributors: [String(req.user.id || req.user._id)],
    });
    if (fatherId) {
      if (await wouldCycle(g.id, id, fatherId)) {
        await doc.deleteOne();
        return res.status(400).json({ code: 'BAD_INPUT', message: '这样会形成父子环，已拒绝' });
      }
      await setFatherRelation(g.id, id, fatherId);
    }
    const me = String(req.user.id || req.user._id);
    if (!(g.contributors || []).includes(me)) {
      g.contributors = [...new Set([...(g.contributors || []), me])];
      await g.save();
    }
    await writeAudit(req, 'person.create', 'person', id, null, {
      ...doc.toObject(), father_id: fatherId || '',
    });
    await awardMerit(me, 'person.create', id);
    res.status(201).json({ code: 'OK', person: doc, father_id: fatherId || '' });
  } catch (err) {
    next(err);
  }
});

// ---------- 关系与世系 ----------

router.get('/:id/relations', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canView(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这部谱' });
    }
    const relations = await Relation.find({ genealogy_id: g.id }).lean();
    res.json({ code: 'OK', relations });
  } catch (err) {
    next(err);
  }
});

// 从 father 关系生成世系树；father 方向：from=子, to=父（与 demo relations 一致）
router.get('/:id/lineage', requireAuth, async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id });
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canView(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这部谱' });
    }
    const persons = await Person.find({ genealogy_id: g.id }).lean();
    const rels = await Relation.find({ genealogy_id: g.id, type: 'father' }).lean();
    const fatherOf = {};
    rels.forEach((r) => { fatherOf[r.from] = r.to; });
    const childrenOf = {};
    Object.entries(fatherOf).forEach(([child, parent]) => {
      (childrenOf[parent] ||= []).push(child);
    });
    const byId = Object.fromEntries(persons.map((p) => [p.id, p]));
    function build(p, depth = 1) {
      if (!p || depth > 12) return null;
      const kids = (childrenOf[p.id] || [])
        .map((cid) => build(byId[cid], depth + 1))
        .filter(Boolean);
      return {
        id: p.id,
        surname: p.surname || '',
        given_name: p.given_name || '',
        name: p.name,
        alias: p.alias,
        years: [p.birth_year, p.death_year].filter(Boolean).join('—') || '',
        rank: p.rank,
        gen: depth,
        children: kids,
      };
    }
    const roots = persons.filter((p) => !fatherOf[p.id]).map((p) => build(p)).filter(Boolean);
    res.json({ code: 'OK', lineage: roots, total: persons.length });
  } catch (err) {
    next(err);
  }
});

export default router;
