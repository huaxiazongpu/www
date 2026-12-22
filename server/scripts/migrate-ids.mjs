// 一次性迁移：账号获得 u- 业务 ID；人物 ID 改 p- 开头；全库同步替换引用。
// 幂等：已有 u- id 的账号、已是 p- 开头的人物会跳过。
// 迁移前务必已 mongodump 备份。
import { connectDB } from '../src/db/connect.js';
import { User, Genealogy, Person, Relation, Source, ClaimRequest, AuditLog } from '../src/models/index.js';
import { newUserId, toPersonId } from '../src/utils/ids.js';

await connectDB();

const stats = { users: 0, persons: 0, genealogies: 0, relations: 0, sources: 0, claims: 0, audits: 0 };

// 1. 账号 -> u-id，建 旧ObjectId字符串 -> 新u-id 映射
const userMap = new Map();
for (const u of await User.find({})) {
  let id = u.id;
  if (!id) {
    id = newUserId();
    u.id = id;
    await u.save();
    stats.users++;
  }
  userMap.set(String(u._id), id);
}
// 兼容：把 u-id 本身也映射到自己
for (const id of userMap.values()) userMap.set(id, id);
const u = (v) => (v ? (userMap.get(String(v)) || String(v)) : v);

// 2. 人物 -> p- id，建 旧人物id -> 新人物id 映射
const personMap = new Map();
for (const p of await Person.find({})) {
  const newId = toPersonId(p.id);
  personMap.set(p.id, newId);
  if (newId !== p.id) {
    p.id = newId;
    await p.save();
    stats.persons++;
  }
}
// 人物映射用纯函数：toPersonId 对旧式 id 转换、对 p- 开头原样返回。
// 不依赖 personMap（重跑时 personMap 里只有已迁移的 p- id，会把旧引用漏掉）。
const personMapUsed = personMap.size; // 保留统计用途
const pid = (v) => (v ? toPersonId(String(v)) : v);

// 3. 谱书里的用户引用
for (const g of await Genealogy.find({})) {
  let dirty = false;
  const mapList = (arr) => (arr || []).map((x) => {
    const nx = u(x);
    if (nx !== x) dirty = true;
    return nx;
  });
  const no = u(g.owner_id); if (no !== g.owner_id) { g.owner_id = no; dirty = true; }
  g.admins = mapList(g.admins);
  g.contributors = mapList(g.contributors);
  g.reviewers = mapList(g.reviewers);
  (g.branch_admins || []).forEach((b) => {
    const nb = u(b.user_id);
    if (nb !== b.user_id) { b.user_id = nb; dirty = true; }
  });
  if (dirty) { await g.save(); stats.genealogies++; }
}

// 4. 人物里的用户引用（认领人、贡献者）
for (const p of await Person.find({})) {
  let dirty = false;
  const nc = u(p.claimed_by); if (nc !== p.claimed_by) { p.claimed_by = nc; dirty = true; }
  const nl = (p.contributors || []).map((x) => { const nx = u(x); if (nx !== x) dirty = true; return nx; });
  p.contributors = nl;
  if (dirty) { await p.save(); }
}

// 5. 关系：from/to 是人物 id。
// 注意：demo 里 spouse 关系的 to 有 null（配氏未建人物节点），schema 要求 to 必填，
// 用 document.save() 会触发校验失败——这里用 updateOne 直接改字段，绕过校验、不改脏数据本身。
for (const r of await Relation.find({}).lean()) {
  const nf = pid(r.from), nt = r.to ? pid(r.to) : r.to;
  if (nf !== r.from || nt !== r.to) {
    await Relation.updateOne({ _id: r._id }, { $set: { from: nf, to: nt } });
    stats.relations++;
  }
}

// 6. 来源：person_id 是人物 id；来源 id 形如 src-<旧人物id> 一并对齐
for (const s of await Source.find({}).lean()) {
  const set = {};
  const np = pid(s.person_id); if (np !== s.person_id) set.person_id = np;
  if (s.id && s.id.startsWith('src-')) {
    const inner = s.id.slice(4);
    const nInner = pid(inner);
    if (nInner !== inner) set.id = 'src-' + nInner;
  }
  if (Object.keys(set).length) { await Source.updateOne({ _id: s._id }, { $set: set }); stats.sources++; }
}

// 7. 认领单：申请/被绑定/处理人是用户 id，person_id 是人物 id
for (const c of await ClaimRequest.find({}).lean()) {
  const set = {};
  for (const k of ['applicant_id', 'target_user_id', 'handled_by']) {
    const nv = u(c[k]); if (nv && nv !== c[k]) set[k] = nv;
  }
  const np = pid(c.person_id); if (np !== c.person_id) set.person_id = np;
  if (Object.keys(set).length) { await ClaimRequest.updateOne({ _id: c._id }, { $set: set }); stats.claims++; }
}

// 8. 审计：actor_id 是用户 id；target_type=person 时 target_id 是人物 id。
//    before/after 是历史快照，保留原样（历史记录不改写）。
for (const a of await AuditLog.find({}).lean()) {
  const set = {};
  const na = u(a.actor_id); if (na && na !== a.actor_id) set.actor_id = na;
  if (a.target_type === 'person') {
    const nt = pid(a.target_id); if (nt && nt !== a.target_id) set.target_id = nt;
  }
  if (Object.keys(set).length) { await AuditLog.updateOne({ _id: a._id }, { $set: set }); stats.audits++; }
}

console.log('[migrate-ids] 完成（幂等，重复运行安全）:');
console.log(' ', JSON.stringify(stats));
console.log('  账号 u-id:', await User.countDocuments({ id: { $exists: true, $ne: '' } }), '/', await User.countDocuments());
console.log('  人物 p-id:', await Person.countDocuments({ id: /^p-/ }), '/', await Person.countDocuments());
process.exit(0);
