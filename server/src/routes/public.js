/**
 * 公开只读接口（无需登录）。
 * 硬规则：只出 status=published 且 visibility=public 的谱与人物；
 * 输出字段走白名单。人物维护人只出公开显示名和角色，不透出内部账号字段。
 */
import express from 'express';
import { Surname, Genealogy, Person, Relation, Source, Hall, Comment, Follow } from '../models/index.js';
import { optionalAuth } from '../middleware/auth.js';
import { findUserById, loadUsersByIds, userPublic } from '../utils/users.js';
import { revisionFilesOf } from '../utils/media.js';
import { toRichHtml } from '../utils/richtext.js';

const router = express.Router();

// 谱：公开条件
const PUB_G = { status: 'published', visibility: 'public' };
// 人物：公开条件。挂谱的还须所属谱已公开；未挂谱的独立人物可单独公开。
const PUB_P = { status: 'published', visibility: 'public' };
const PUB_H = { status: 'published', visibility: 'public' };

// 谱输出白名单
const gOut = (g) => ({
  id: g.id,
  surname_id: g.surname_id,
  surname_name: g.surname_name || '',
  name: g.name,
  branch: g.branch || '',
  place: g.place || '',
  version: g.version || '',
  editor: g.editor || '',
  era: g.era || '',
  source_type: g.source_type || '',
  preface: g.preface || '',
  catalog: g.catalog || '',
  description: g.description || '',
  volumes: g.volumes || [],
  hall_id: g.hall_id || '',
  version_no: g.version_no || 1,
  updated_at: g.updated_at,
});

const mediaOut = (m) => ({
  type: m.type,
  src: m.src,
  title: m.title || '',
  note: m.note || '',
  poster: m.poster || '',
});

const hOut = (h) => ({
  id: h.id,
  name: h.name,
  hall_name: h.hall_name || '',
  place: h.place || '',
  founded: h.founded || '',
  intro: h.intro || '',
  genealogy_id: h.genealogy_id || '',
  photos: (h.photos || []).map(mediaOut),
  videos: (h.videos || []).map(mediaOut),
  events: (h.events || []).map((e) => ({ year: e.year || '', title: e.title || '', detail: toRichHtml(e.detail) })),
  news: (h.news || []).map((n) => ({ date: n.date || '', tag: n.tag || '', title: n.title || '', summary: toRichHtml(n.summary) })),
  revisions: (h.revisions || []).map((r) => {
    const files = revisionFilesOf(r);
    const first = files[0] || { pdf: '', filename: '' };
    return {
      edition: r.edition || '',
      year: r.year || '',
      editor: r.editor || '',
      note: toRichHtml(r.note),
      files,
      pdf: first.pdf,
      filename: first.filename,
    };
  }),
  version_no: h.version_no || 1,
  updated_at: h.updated_at,
});

// 人物输出白名单（列表/世系节点用）
const pOut = (p) => ({
  id: p.id,
  genealogy_id: p.genealogy_id,
  branch: p.branch || '',
  surname: p.surname || '',
  given_name: p.given_name || '',
  name: p.name,
  alias: p.alias || [],
  gender: p.gender || 'unknown',
  birth_year: p.birth_year,
  death_year: p.death_year,
  native_place: p.native_place || '',
  rank: p.rank || '',
  spouse: p.spouse || '',
  years: formatYears(p.birth_year, p.death_year),
});

function formatYear(y) {
  if (y == null || y === '') return '';
  const n = Number(y);
  if (!Number.isFinite(n)) return '';
  return n < 0 ? '前' + Math.abs(n) : String(n);
}

function formatYears(birth, death) {
  return [formatYear(birth), formatYear(death)].filter(Boolean).join('—');
}

// 先取公开谱 id 集合，人物必须落在其中
async function publicGenealogyIds() {
  const gs = await Genealogy.find(PUB_G).select('id').lean();
  return gs.map((g) => g.id);
}

// 公开人物：已发布且公开；挂谱的还须所属谱已公开
async function publicPersonsByIds(ids) {
  const uniq = [...new Set((ids || []).filter(Boolean))];
  if (!uniq.length) return [];
  const docs = await Person.find({ id: { $in: uniq }, ...PUB_P }).lean();
  const gids = [...new Set(docs.map((p) => p.genealogy_id).filter(Boolean))];
  const open = new Set(
    gids.length
      ? (await Genealogy.find({ id: { $in: gids }, ...PUB_G }).select('id').lean()).map((g) => g.id)
      : []
  );
  return docs.filter((p) => !p.genealogy_id || open.has(p.genealogy_id));
}

async function loadPublicPerson(id) {
  const [p] = await publicPersonsByIds([id]);
  return p || null;
}

function clampDepth(raw, fallback, max = 12) {
  let depth = parseInt(raw, 10);
  if (!Number.isFinite(depth)) depth = fallback;
  return Math.max(1, Math.min(depth, max));
}

function lineageNode(p, level, kids, childCount, depth) {
  return {
    ...pOut(p),
    gen: level,
    child_count: childCount,
    has_more: childCount > 0 && level >= depth,
    children: kids,
  };
}

async function surnameNameMap() {
  const surnames = await Surname.find({}).select('id name').lean();
  return Object.fromEntries(surnames.map((s) => [s.id, s.name]));
}

function withSurnameName(g, names) {
  return { ...gOut(g), surname_name: g.surname_name || names[g.surname_id] || '' };
}

// ---------- 姓氏列表 ----------
router.get('/surnames', async (req, res, next) => {
  try {
    const ids = await publicGenealogyIds();
    const surnames = await Surname.find({}).lean();
    // 统计每个姓下已公开谱数
    const countBy = {};
    for (const g of await Genealogy.find({ id: { $in: ids } }).select('surname_id').lean()) {
      countBy[g.surname_id] = (countBy[g.surname_id] || 0) + 1;
    }
    const list = surnames
      .map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        hall: s.hall || '',
        book_count: countBy[s.id] || 0,
      }))
      .filter((s) => s.book_count > 0)
      .sort((a, b) => {
        if (a.name === '何') return -1;
        if (b.name === '何') return 1;
        const tail = ['马', '洪', '郎'];
        const ia = tail.indexOf(a.name);
        const ib = tail.indexOf(b.name);
        if (ia !== -1 || ib !== -1) {
          if (ia === -1) return -1;
          if (ib === -1) return 1;
          return ia - ib;
        }
        return b.book_count - a.book_count;
      });
    res.json({ code: 'OK', surnames: list, total: list.length });
  } catch (err) {
    next(err);
  }
});

// ---------- 公开谱书列表 ----------
router.get('/genealogies', async (req, res, next) => {
  try {
    const { surname, q } = req.query;
    const filter = { ...PUB_G };
    if (surname) filter.surname_id = String(surname);
    if (q) {
      const re = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: re }, { place: re }, { editor: re }, { branch: re }];
    }
    const items = await Genealogy.find(filter).sort({ updated_at: -1 }).lean();
    const names = await surnameNameMap();
    res.json({ code: 'OK', genealogies: items.map((g) => withSurnameName(g, names)), total: items.length });
  } catch (err) {
    next(err);
  }
});

// ---------- 谱详情 ----------
router.get('/genealogies/:id', async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id, ...PUB_G }).lean();
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在或未公开' });
    const persons = await Person.find({ genealogy_id: g.id, ...PUB_P }).lean();
    const rels = await Relation.find({ genealogy_id: g.id, type: 'father' }).lean();
    const byId = Object.fromEntries(persons.map((p) => [p.id, p]));
    const fatherOf = {};
    rels.forEach((r) => {
      if (byId[r.from] && byId[r.to]) fatherOf[r.from] = r.to;
    });
    const genOf = (id) => {
      let n = 1;
      let cur = id;
      const seen = new Set();
      while (fatherOf[cur] && byId[fatherOf[cur]] && !seen.has(cur)) {
        seen.add(cur);
        cur = fatherOf[cur];
        n += 1;
      }
      return n;
    };
    const founderDoc = persons.find((p) => !fatherOf[p.id]) || persons[0] || null;
    const examples = persons
      .map((p) => ({ ...pOut(p), gen: genOf(p.id) }))
      .sort((a, b) => a.gen - b.gen || String(a.id).localeCompare(String(b.id)))
      .slice(0, 6);
    const names = await surnameNameMap();
    res.json({
      code: 'OK',
      genealogy: {
        ...withSurnameName(g, names),
        person_count: persons.length,
        founder: founderDoc
          ? { ...pOut(founderDoc), gen: genOf(founderDoc.id) }
          : null,
        examples,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ---------- 世系树（支持 root + depth 下钻） ----------
router.get('/genealogies/:id/lineage', async (req, res, next) => {
  try {
    const g = await Genealogy.findOne({ id: req.params.id, ...PUB_G }).lean();
    if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '谱书不存在或未公开' });

    const persons = await Person.find({ genealogy_id: g.id, ...PUB_P }).lean();
    const rels = await Relation.find({ genealogy_id: g.id, type: 'father' }).lean();
    const byId = Object.fromEntries(persons.map((p) => [p.id, p]));
    const fatherOf = {};
    const childrenOf = {};
    rels.forEach((r) => {
      // 父子两端都必须在公开人物集合内
      if (!byId[r.from] || !byId[r.to]) return;
      fatherOf[r.from] = r.to;
      (childrenOf[r.to] ||= []).push(r.from);
    });

    // 深度参数，默认 3，钳制 1~12
    let depth = parseInt(req.query.depth, 10);
    if (!Number.isFinite(depth)) depth = 3;
    depth = Math.max(1, Math.min(depth, 12));
    const rootId = req.query.root ? String(req.query.root) : '';

    function build(p, level) {
      if (!p || level > depth) return null;
      const kids = (childrenOf[p.id] || [])
        .sort((a, b) => (byId[a]?.rank || '').localeCompare(byId[b]?.rank || '', 'zh'))
        .map((cid) => build(byId[cid], level + 1))
        .filter(Boolean);
      return {
        ...pOut(p),
        gen: level,
        child_count: (childrenOf[p.id] || []).length,
        has_more: (childrenOf[p.id] || []).length > 0 && level >= depth,
        children: kids,
      };
    }

    let roots;
    let viewRoot = null;
    if (rootId && byId[rootId]) {
      viewRoot = pOut(byId[rootId]);
      roots = [build(byId[rootId], 1)].filter(Boolean);
    } else {
      roots = persons.filter((p) => !fatherOf[p.id]).map((p) => build(p, 1)).filter(Boolean);
    }

    res.json({
      code: 'OK',
      genealogy: gOut(g),
      lineage: roots,
      viewRoot,
      depth,
      total: persons.length,
    });
  } catch (err) {
    next(err);
  }
});

// ---------- 公开人物（独立档案 + 公开谱中的人） ----------
router.get('/persons', async (_req, res, next) => {
  try {
    const ids = await publicGenealogyIds();
    const persons = await Person.find({
      ...PUB_P,
      $or: [{ genealogy_id: { $in: ids } }, { genealogy_id: '' }, { genealogy_id: { $exists: false } }],
    }).sort({ updated_at: -1 }).limit(200).lean();
    persons.sort((a, b) => {
      const ap = (a.media || []).some((m) => m.type !== 'video' && m.src) ? 1 : 0;
      const bp = (b.media || []).some((m) => m.type !== 'video' && m.src) ? 1 : 0;
      return bp - ap;
    });
    const gMap = Object.fromEntries(
      (await Genealogy.find({ id: { $in: ids } }).select('id name').lean()).map((g) => [g.id, g.name])
    );
    res.json({
      code: 'OK',
      persons: persons.map((p) => {
        const photos = (p.media || []).filter((m) => m.type !== 'video' && m.src);
        const videos = (p.media || []).filter((m) => m.type === 'video' && m.src);
        return {
          ...pOut(p),
          kind: p.kind || 'relative',
          genealogy_name: gMap[p.genealogy_id] || (p.genealogy_id ? '' : '独立人物'),
          cover: photos[0]?.src || '',
          has_photo: photos.length > 0,
          has_video: videos.length > 0,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

// ---------- 人物世系（子孙 / 父亲祖辈，独立人物与谱中人物都可用） ----------
router.get('/persons/:id/lineage', async (req, res, next) => {
  try {
    const root = await loadPublicPerson(req.params.id);
    if (!root) return res.status(404).json({ code: 'NOT_FOUND', message: '人物不存在或未公开' });

    const view = req.query.view === 'ancestors' ? 'ancestors' : 'descendants';
    const depth = clampDepth(req.query.depth, view === 'ancestors' ? 12 : 16, view === 'ancestors' ? 12 : 20);
    let genealogy = null;
    if (root.genealogy_id) {
      genealogy = await Genealogy.findOne({ id: root.genealogy_id, ...PUB_G }).lean();
    }

    let lineage = [];
    let total = 1;

    if (view === 'ancestors') {
      const chain = [root];
      const seen = new Set([root.id]);
      let cur = root;
      while (chain.length < depth) {
        const rel = await Relation.findOne({ from: cur.id, type: 'father' }).lean();
        if (!rel) break;
        const father = await loadPublicPerson(rel.to);
        if (!father || seen.has(father.id)) break;
        seen.add(father.id);
        chain.unshift(father);
        cur = father;
      }
      total = chain.length;
      let node = null;
      for (let i = chain.length - 1; i >= 0; i -= 1) {
        const kids = node ? [node] : [];
        node = lineageNode(chain[i], i + 1, kids, kids.length, depth);
      }
      lineage = node ? [node] : [];
    } else {
      const byId = { [root.id]: root };
      const childrenOf = {};
      let frontier = [root.id];
      for (let level = 1; level < depth && frontier.length; level += 1) {
        const rels = await Relation.find({ type: 'son', from: { $in: frontier } }).lean();
        const kids = await publicPersonsByIds(rels.map((r) => r.to));
        const kidMap = Object.fromEntries(kids.map((k) => [k.id, k]));
        const next = [];
        for (const r of rels) {
          const child = kidMap[r.to];
          if (!child || byId[child.id]) continue;
          byId[child.id] = child;
          (childrenOf[r.from] ||= []).push(child.id);
          next.push(child.id);
        }
        frontier = next;
      }
      const leafIds = Object.keys(byId).filter((id) => !(childrenOf[id] || []).length);
      const extraRels = leafIds.length
        ? await Relation.find({ type: 'son', from: { $in: leafIds } }).lean()
        : [];
      const extraKids = await publicPersonsByIds(extraRels.map((r) => r.to));
      const extraSet = new Set(extraKids.map((k) => k.id));
      const extraCount = {};
      extraRels.forEach((r) => {
        if (!extraSet.has(r.to)) return;
        extraCount[r.from] = (extraCount[r.from] || 0) + 1;
      });

      function build(id, level) {
        const p = byId[id];
        if (!p || level > depth) return null;
        const childIds = (childrenOf[id] || [])
          .slice()
          .sort((a, b) => (byId[a]?.rank || '').localeCompare(byId[b]?.rank || '', 'zh'));
        const kids = childIds.map((cid) => build(cid, level + 1)).filter(Boolean);
        const childCount = childIds.length || extraCount[id] || 0;
        return lineageNode(p, level, kids, childCount, depth);
      }

      lineage = [build(root.id, 1)].filter(Boolean);
      total = Object.keys(byId).length;
    }

    res.json({
      code: 'OK',
      person: pOut(root),
      genealogy: genealogy ? gOut(genealogy) : null,
      view,
      lineage,
      viewRoot: pOut(root),
      depth,
      total,
    });
  } catch (err) {
    next(err);
  }
});

// ---------- 人物详情（含来源与直系亲属） ----------
router.get('/persons/:id', async (req, res, next) => {
  try {
    const p = await Person.findOne({ id: req.params.id, ...PUB_P }).lean();
    if (!p) return res.status(404).json({ code: 'NOT_FOUND', message: '人物不存在或未公开' });
    let g = null;
    if (p.genealogy_id) {
      g = await Genealogy.findOne({ id: p.genealogy_id, ...PUB_G }).lean();
      if (!g) return res.status(404).json({ code: 'NOT_FOUND', message: '人物所属谱未公开' });
    }

    const sources = await Source.find({ person_id: p.id }).lean();
    const comments = await Comment.find({ person_id: p.id }).sort({ created_at: -1 }).lean();
    const rels = await Relation.find({ $or: [{ from: p.id }, { to: p.id }] }).lean();
    const relatedIds = [...new Set(rels.flatMap((r) => [r.from, r.to]).filter((id) => id !== p.id))];
    const relatedPub = relatedIds.length
      ? await Person.find({ id: { $in: relatedIds }, ...PUB_P }).select('id name surname given_name alias gender birth_year death_year genealogy_id').lean()
      : [];
    const pubMap = Object.fromEntries(relatedPub.map((x) => [x.id, x]));
    const fatherRel = rels.find((r) => r.type === 'father' && r.from === p.id && pubMap[r.to]);
    const childIds = rels.filter((r) => r.type === 'son' && r.from === p.id && pubMap[r.to]).map((r) => r.to);
    const father = fatherRel ? pubMap[fatherRel.to] : null;
    const childDocs = childIds.map((id) => pubMap[id]).filter(Boolean);
    let siblings = [];
    if (father) {
      const sibRels = await Relation.find({ type: 'son', from: father.id, to: { $ne: p.id } }).lean();
      const sibIds = sibRels.map((r) => r.to);
      if (sibIds.length) {
        siblings = await Person.find({ id: { $in: sibIds }, ...PUB_P })
          .select('id name surname given_name alias gender birth_year death_year').lean();
      }
    }
    let grandchildren = [];
    if (childIds.length) {
      const grandRels = await Relation.find({ type: 'son', from: { $in: childIds } }).lean();
      const grandIds = [...new Set(grandRels.map((r) => r.to))];
      if (grandIds.length) {
        grandchildren = await Person.find({ id: { $in: grandIds }, ...PUB_P })
          .select('id name surname given_name alias gender birth_year death_year').lean();
      }
    }
    const relOut = (x) => ({
      id: x.id,
      surname: x.surname || '',
      given_name: x.given_name || '',
      name: x.name,
      alias: x.alias || [],
      gender: x.gender || 'unknown',
      birth_year: x.birth_year,
      death_year: x.death_year,
      years: formatYears(x.birth_year, x.death_year),
    });

    const maintainerIds = [];
    const maintainerRoles = [];
    const pushMaintainer = (id, role) => {
      const key = String(id || '').trim();
      if (!key || maintainerIds.includes(key)) return;
      maintainerIds.push(key);
      maintainerRoles.push(role);
    };
    pushMaintainer(p.claimed_by, '认领人');
    pushMaintainer(p.owner_id, '录入人');
    for (const cid of p.contributors || []) pushMaintainer(cid, '维护人');
    const resolveMaintainers = async () => {
      const users = await loadUsersByIds(maintainerIds);
      const list = [];
      maintainerIds.forEach((id, i) => {
        const u = users[id];
        if (!u) return;
        if (list.some((m) => m.id === u.id)) return;
        list.push({
          id: u.id,
          name: u.display_name || u.username,
          role: maintainerRoles[i],
        });
      });
      return list;
    };
    let maintainers = await resolveMaintainers();
    if (!maintainers.length && g?.owner_id) pushMaintainer(g.owner_id, '谱书主事人');
    if (!maintainers.length && g?.hall_id) {
      const hall = await Hall.findOne({ id: g.hall_id }).select('owner_id').lean();
      if (hall?.owner_id) pushMaintainer(hall.owner_id, '祠堂主事人');
    }
    if (!maintainers.length && g?.id) {
      const hall = await Hall.findOne({ genealogy_id: g.id }).select('owner_id').lean();
      if (hall?.owner_id) pushMaintainer(hall.owner_id, '祠堂主事人');
    }
    if (!maintainers.length) maintainers = await resolveMaintainers();

    res.json({
      code: 'OK',
      person: {
        ...pOut(p),
        kind: p.kind || 'relative',
        bio: p.bio || '',
        memoir: p.memoir || '',
        media: (p.media || []).map(mediaOut),
        sources: sources.map((s) => ({ vol: s.vol || '', page: s.page || '', quote: s.quote || '', scan: s.scan || '' })),
      },
      genealogy: g ? gOut(g) : null,
      father: father ? relOut(father) : null,
      children: childDocs.map(relOut),
      siblings: siblings.map(relOut),
      grandchildren: grandchildren.map(relOut),
      comments: comments.map((c) => ({
        id: c.id,
        author_name: c.author_name || '',
        relation: c.relation || '',
        text: c.text,
        source: c.source || '',
        created_at: c.created_at,
      })),
      maintainers,
    });
  } catch (err) {
    next(err);
  }
});

// ---------- 祠堂 ----------
router.get('/halls', async (req, res, next) => {
  try {
    const halls = await Hall.find(PUB_H).sort({ updated_at: -1 }).lean();
    res.json({
      code: 'OK',
      halls: halls.map((h) => ({
        id: h.id,
        name: h.name,
        hall_name: h.hall_name || '',
        place: h.place || '',
        founded: h.founded || '',
        genealogy_id: h.genealogy_id || '',
        cover: (h.photos || [])[0]?.src || '',
        updated_at: h.updated_at,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users/:id', optionalAuth, async (req, res, next) => {
  try {
    const user = await findUserById(req.params.id);
    if (!user || user.status !== 'active') {
      return res.status(404).json({ code: 'NOT_FOUND', message: '用户不存在' });
    }
    const id = String(user.id || user._id);
    const [followers, following] = await Promise.all([
      Follow.countDocuments({ followee_id: id }),
      Follow.countDocuments({ follower_id: id }),
    ]);
    let isFollowing = false;
    if (req.user) {
      const me = String(req.user.id || req.user._id);
      isFollowing = Boolean(await Follow.exists({ follower_id: me, followee_id: id }));
    }
    res.json({
      code: 'OK',
      user: userPublic(user),
      followers,
      following,
      is_following: isFollowing,
      is_self: req.user ? String(req.user.id || req.user._id) === id : false,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/halls/:id', async (req, res, next) => {
  try {
    const hall = await Hall.findOne({ id: req.params.id, ...PUB_H }).lean();
    if (!hall) return res.status(404).json({ code: 'NOT_FOUND', message: '祠堂不存在或未公开' });
    let genealogy = null;
    if (hall.genealogy_id) {
      const g = await Genealogy.findOne({ id: hall.genealogy_id, ...PUB_G }).lean();
      if (g) genealogy = gOut(g);
    }
    res.json({ code: 'OK', hall: hOut(hall), genealogy });
  } catch (err) {
    next(err);
  }
});

// ---------- 检索 ----------
router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ code: 'OK', results: [], total: 0 });
    const ids = await publicGenealogyIds();
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const persons = await Person.find({
      ...PUB_P,
      $and: [
        { $or: [{ genealogy_id: { $in: ids } }, { genealogy_id: '' }, { genealogy_id: { $exists: false } }] },
        { $or: [{ name: re }, { surname: re }, { given_name: re }, { alias: re }, { native_place: re }, { rank: re }] },
      ],
    }).limit(200).lean();
    const gMap = Object.fromEntries(
      (await Genealogy.find({ id: { $in: ids } }).select('id name').lean()).map((g) => [g.id, g.name])
    );
    const results = persons.map((p) => ({ ...pOut(p), genealogy_name: gMap[p.genealogy_id] || (p.genealogy_id ? '' : '独立人物') }));
    res.json({ code: 'OK', results, total: results.length });
  } catch (err) {
    next(err);
  }
});

export default router;
