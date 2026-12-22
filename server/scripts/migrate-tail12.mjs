// 把旧格式人物 ID（尾段 4 位十进制 / 8 位 36 进制）统一成 12 位 36 进制。
// 确定性映射：保留前面所有段，只把最后一段补齐到 12 位：
//   p-he-2024-0001        -> p-he-2024-000000000001
//   p-mxmlz9xb-00000001   -> p-mxmlz9xb-000000000001
//   已是 12 位的原样返回。
// 幂等：可重复运行；第二次跑时所有 ID 已是 12 位，映射为自身，不改任何东西。
import { connectDB } from '../src/db/connect.js';
import { Person, Relation, Source, ClaimRequest, AuditLog, Counter } from '../src/models/index.js';

await connectDB();

// 纯函数：把任意旧人物 ID 规范为 12 位尾段。
// 尾段是数值，但不同历史阶段基数不同：
//   - 4 位十进制："0001"=1, "0010"=10 （demo 迁来的旧数据）
//   - 8 位 36 进制："0001"=1, "000a"=10, "0010"=36 （上一轮过渡版）
// 所以按位数分别解析，再统一用 36 进制输出 12 位。
function to12(id) {
  if (!id) return id;
  const s = String(id);
  const m = s.match(/^(.+)-([0-9a-z]+)$/);
  if (!m) return s;
  const tail = m[2];
  if (tail.length === 12) return s;
  let val;
  if (tail.length === 4 && /^\d+$/.test(tail)) val = parseInt(tail, 10);
  else if (tail.length === 8 && /^[0-9a-z]+$/.test(tail)) val = parseInt(tail, 36);
  else return s; // 其它形态不动
  if (!Number.isFinite(val)) return s;
  return `${m[1]}-${val.toString(36).padStart(12, '0')}`;
}

const stats = { persons: 0, relations: 0, sources: 0, claims: 0, audits: 0, counters: 0 };
const people = await Person.find({}).lean();
const map = new Map();
for (const p of people) {
  const n = to12(p.id);
  if (n !== p.id) map.set(p.id, n);
}
console.log('需要迁移的人物 ID:', map.size, '/', people.length);

const bump = (doc, key) => {
  const v = map.get(String(doc[key] ?? ''));
  return v === undefined ? null : v;
};

// 1. 人物本体：用 updateOne 绕过 required 校验（历史脏数据 to=null 等）
for (const [oldId, newId] of map) {
  await Person.updateOne({ id: oldId }, { $set: { id: newId } });
  stats.persons++;
}

// 2. 关系：from/to 都是人物 id
for (const r of await Relation.find({}).lean()) {
  const nf = bump(r, 'from'), nt = bump(r, 'to');
  if (nf || nt) {
    const set = {};
    if (nf) set.from = nf;
    if (nt) set.to = nt;
    await Relation.updateOne({ _id: r._id }, { $set: set });
    stats.relations++;
  }
}

// 3. 来源：person_id 是人物 id；src-<人物id> 的来源 id 同步对齐
for (const s of await Source.find({}).lean()) {
  const np = bump(s, 'person_id');
  let newId;
  if (s.id && s.id.startsWith('src-')) {
    const inner = to12(s.id.slice(4));
    if (inner !== s.id.slice(4)) newId = 'src-' + inner;
  }
  if (np || newId) {
    const set = {};
    if (np) set.person_id = np;
    if (newId) set.id = newId;
    await Source.updateOne({ _id: s._id }, { $set: set });
    stats.sources++;
  }
}

// 4. 认领单：person_id 是人物 id
for (const c of await ClaimRequest.find({}).lean()) {
  const np = bump(c, 'person_id');
  if (np) {
    await ClaimRequest.updateOne({ _id: c._id }, { $set: { person_id: np } });
    stats.claims++;
  }
}

// 5. 审计：target_type=person 时 target_id 是人物 id；快照 before/after 不改写（历史记录）
for (const a of await AuditLog.find({ target_type: 'person' }).lean()) {
  const nt = bump(a, 'target_id');
  if (nt) {
    await AuditLog.updateOne({ _id: a._id }, { $set: { target_id: nt } });
    stats.audits++;
  }
}

// 6. 计数器：按每部谱当前最大人物序号补齐/修正，避免后续新建人物撞号。
//    谱 ID 形如 g-<码>；旧谱（如 he-2024）的 counter key 用 g- 前缀统一。
const byGenealogy = new Map();
for (const p of await Person.find({}).lean()) {
  const m = String(p.id).match(/^(.+)-([0-9a-z]{12})$/);
  if (!m) continue;
  const seq = parseInt(m[2], 36);
  const gid = p.genealogy_id;
  byGenealogy.set(gid, Math.max(byGenealogy.get(gid) || 0, Number.isFinite(seq) ? seq : 0));
}
for (const [gid, maxSeq] of byGenealogy) {
  const key = 'person:' + gid; // 与 utils/ids.js 的 newPersonId 取号 key 保持一致
  const cur = await Counter.findOne({ _id: key }).lean();
  // 只有当前计数器落后于已存在最大序号时才上调，避免回退
  if (!cur || (cur.seq || 0) < maxSeq) {
    await Counter.updateOne(
      { _id: key },
      { $set: { seq: maxSeq } },
      { upsert: true }
    );
    stats.counters++;
  }
}

console.log('迁移完成:', JSON.stringify(stats));
process.exit(0);
