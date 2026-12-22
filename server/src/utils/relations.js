import { Relation } from '../models/index.js';

// 从候选父亲往上追溯，若回到本人则成环。人物 ID 全局唯一，不按谱书收口。
export async function wouldCycle(_gid, childId, candidateFatherId) {
  let cur = candidateFatherId;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    if (cur === childId) return true;
    seen.add(cur);
    const rel = await Relation.findOne({ from: cur, type: 'father' });
    cur = rel ? rel.to : null;
  }
  return false;
}

// 写入一对父子：先清掉子女原来的父亲，再写 father / son 两条
export async function setFatherRelation(gid, childId, fatherId) {
  const before = await Relation.find({ from: childId, type: 'father' }).lean();
  for (const r of before) {
    await Relation.deleteMany({ from: r.to, to: childId, type: 'son' });
  }
  await Relation.deleteMany({ from: childId, type: 'father' });
  await Relation.deleteMany({ from: fatherId, to: childId, type: 'son' });
  await Relation.create([
    { from: childId, to: fatherId, type: 'father', genealogy_id: gid || '' },
    { from: fatherId, to: childId, type: 'son', genealogy_id: gid || '' },
  ]);
  return before;
}

export async function clearFatherRelation(_gid, childId) {
  const before = await Relation.find({ from: childId, type: 'father' }).lean();
  for (const r of before) {
    await Relation.deleteMany({ from: r.to, to: childId, type: 'son' });
  }
  await Relation.deleteMany({ from: childId, type: 'father' });
  return before;
}
