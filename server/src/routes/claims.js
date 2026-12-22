import { Router } from 'express';
import { z } from 'zod';
import { Genealogy, Person, Relation, User, ClaimRequest } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { canManage, canReachPerson, isBranchAdmin, buildFatherMap } from '../utils/permissions.js';
import { writeAudit } from '../utils/audit.js';
import { newClaimId } from '../utils/ids.js';

const router = Router();

// 发起认领 / 加入申请。
// direction=invite：谱方发起，待「被绑定人本人」确认；
// direction=apply ：用户自己发起，待「谱管理员」同意。
const createSchema = z.object({
  genealogy_id: z.string().trim().min(1),
  type: z.enum(['bind', 'join']),
  person_id: z.string().trim().optional().default(''),
  target_user_id: z.string().trim().min(1, '请指定要绑定的账号'),
  direction: z.enum(['invite', 'apply']),
  note: z.string().trim().max(500).optional().default(''),
});

function bad(res, err) {
  return res.status(400).json({ code: 'BAD_INPUT', message: '填写的信息格式不对', details: err.flatten().fieldErrors });
}

async function loadGenealogy(gid) {
  return Genealogy.findOne({ id: gid });
}

// 审批权限：invite 由被绑定人本人处理；apply 由谱管理员处理
function canDecide(user, claim, genealogy) {
  const me = String(user.id || user._id);
  if (claim.direction === 'invite') return me === claim.target_user_id;
  return canManage(user, genealogy);
}

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error);
    const { genealogy_id, type, person_id, target_user_id, direction, note } = parsed.data;
    const me = String(req.user.id || req.user._id);

    const g = await loadGenealogy(genealogy_id);
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });

    const target = await User.findOne({ id: target_user_id });
    if (!target || target.status !== 'active') {
      return res.status(400).json({ code: 'BAD_INPUT', message: '要绑定的账号不存在或不可用' });
    }

    // apply 只能拿自己当被绑定人；invite 必须是谱方（主事人/管理员/分支管理员）发起
    if (direction === 'apply' && target_user_id !== me) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '申请只能绑定自己的账号' });
    }
    if (direction === 'invite' && !canManage(req.user, g)) {
      if (!isBranchAdmin(req.user, g) || type !== 'bind') {
        return res.status(403).json({ code: 'FORBIDDEN', message: '只有谱管理员能发起邀请' });
      }
    }

    let person = null;
    if (type === 'bind') {
      if (!person_id) return res.status(400).json({ code: 'BAD_INPUT', message: '认领需要指定人物' });
      person = await Person.findOne({ id: person_id, genealogy_id });
      if (!person) return res.status(400).json({ code: 'BAD_INPUT', message: '人物不在同一部谱里' });
      // 分支管理员只能邀请认领自己管辖范围内的人物
      if (direction === 'invite' && !canManage(req.user, g)) {
        const rels = await Relation.find({ genealogy_id }).lean();
        if (!canReachPerson(req.user, g, person_id, buildFatherMap(rels))) {
          return res.status(403).json({ code: 'FORBIDDEN', message: '这个人物不在你管辖的分支内' });
        }
      }
      if (person.claimed_by && person.claimed_by !== target_user_id) {
        return res.status(409).json({ code: 'ALREADY_CLAIMED', message: '这条人物已被其他人认领' });
      }
    } else if ((g.contributors || []).includes(target_user_id)) {
      return res.status(409).json({ code: 'ALREADY_JOINED', message: '这个账号已经在本谱成员里了' });
    }

    const dup = await ClaimRequest.findOne({
      genealogy_id, type, person_id: person_id || '', target_user_id, status: 'pending',
    });
    if (dup) return res.status(409).json({ code: 'DUPLICATE', message: '已经有一条待处理的申请了' });

    const claim = await ClaimRequest.create({
      id: newClaimId(),
      genealogy_id,
      type,
      person_id: person_id || '',
      applicant_id: me,
      applicant_name: req.user.display_name || req.user.username,
      target_user_id,
      target_user_name: target.display_name || target.username,
      direction,
      note,
    });
    await writeAudit(req, 'claim.create', 'claim', claim.id, null, claim.toObject());
    res.status(201).json({ code: 'OK', claim });
  } catch (err) {
    next(err);
  }
});

// 我的审批单：incoming=等我确认的邀请，toApprove=等我审批的申请，outgoing=我发起的
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const me = String(req.user.id || req.user._id);
    const [incoming, outgoing] = await Promise.all([
      ClaimRequest.find({ target_user_id: me, direction: 'invite', status: 'pending' }).lean(),
      ClaimRequest.find({ applicant_id: me }).sort({ created_at: -1 }).lean(),
    ]);
    // 我管理的谱里、需要我审批的 apply 申请
    const managed = await Genealogy.find({
      $or: [
        { owner_id: me },
        { admins: me },
        ...(req.user.role === 'admin' || req.user.role === 'chief_editor' ? [{}] : []),
      ],
    }).select('id').lean();
    const gids = managed.map((g) => g.id);
    const toApprove = gids.length
      ? await ClaimRequest.find({ genealogy_id: { $in: gids }, direction: 'apply', status: 'pending' }).lean()
      : [];
    const names = await Genealogy.find({ id: { $in: [...new Set([...incoming, ...outgoing, ...toApprove].map((c) => c.genealogy_id))] } })
      .select('id name').lean();
    const nameMap = Object.fromEntries(names.map((g) => [g.id, g.name]));
    const withName = (c) => ({ ...c, genealogy_name: nameMap[c.genealogy_id] || c.genealogy_id });
    res.json({
      code: 'OK',
      incoming: incoming.map(withName),
      toApprove: toApprove.map(withName),
      outgoing: outgoing.map(withName),
    });
  } catch (err) {
    next(err);
  }
});

// 某部谱的所有审批单（主事人/管理员/分支管理员可见）
router.get('/genealogy/:gid', requireAuth, async (req, res, next) => {
  try {
    const g = await loadGenealogy(req.params.gid);
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canManage(req.user, g) && !isBranchAdmin(req.user, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '无权查看这部谱的审批单' });
    }
    const claims = await ClaimRequest.find({ genealogy_id: g.id }).sort({ created_at: -1 }).lean();
    res.json({ code: 'OK', claims });
  } catch (err) {
    next(err);
  }
});

async function decide(req, res, decision, next) {
  try {
    const claim = await ClaimRequest.findOne({ id: req.params.id });
    if (!claim) return res.status(404).json({ code: 'NOT_FOUND', message: '申请不存在' });
    if (claim.status !== 'pending') {
      return res.status(409).json({ code: 'DECIDED', message: '这条申请已经处理过了' });
    }
    const g = await loadGenealogy(claim.genealogy_id);
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在' });
    if (!canDecide(req.user, claim, g)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '这条申请不该由你处理' });
    }

    const before = claim.toObject();
    const handleNote = String(req.body?.note || '').trim().slice(0, 300);

    if (decision === 'approved') {
      if (claim.type === 'bind') {
        const person = await Person.findOne({ id: claim.person_id, genealogy_id: claim.genealogy_id });
        if (!person) return res.status(404).json({ code: 'NOT_FOUND', message: '人物已不存在' });
        if (person.claimed_by && person.claimed_by !== claim.target_user_id) {
          return res.status(409).json({ code: 'ALREADY_CLAIMED', message: '这条人物已被其他人认领' });
        }
        person.claimed_by = claim.target_user_id;
        person.contributors = [...new Set([...(person.contributors || []), claim.target_user_id])];
        await person.save();
      }
      // 认领 / 加入都让被绑定人成为本谱成员
      g.contributors = [...new Set([...(g.contributors || []), claim.target_user_id])];
      await g.save();
    }

    claim.status = decision;
    claim.handled_by = String(req.user.id || req.user._id);
    claim.handle_note = handleNote;
    claim.handled_at = new Date();
    await claim.save();
    await writeAudit(req, `claim.${decision}`, 'claim', claim.id, before, claim.toObject());
    res.json({ code: 'OK', claim });
  } catch (err) {
    next(err);
  }
};

router.post('/:id/approve', requireAuth, (req, res, next) => decide(req, res, 'approved', next));
router.post('/:id/reject', requireAuth, (req, res, next) => decide(req, res, 'rejected', next));

// 发起人撤回尚未处理的申请
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const claim = await ClaimRequest.findOne({ id: req.params.id });
    if (!claim) return res.status(404).json({ code: 'NOT_FOUND', message: '申请不存在' });
    if (String(claim.applicant_id) !== String(req.user.id || req.user._id)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: '只能撤回自己发起的申请' });
    }
    if (claim.status !== 'pending') {
      return res.status(409).json({ code: 'DECIDED', message: '已经处理的申请不能撤回' });
    }
    const before = claim.toObject();
    await claim.deleteOne();
    await writeAudit(req, 'claim.cancel', 'claim', claim.id, before, null);
    res.json({ code: 'OK', deleted: claim.id });
  } catch (err) {
    next(err);
  }
});

export default router;
