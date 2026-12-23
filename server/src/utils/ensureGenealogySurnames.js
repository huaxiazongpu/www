import { Genealogy, Surname } from '../models/index.js';

export async function ensureGenealogySurnames() {
  const missing = await Genealogy.find({
    $or: [{ surname_name: { $exists: false } }, { surname_name: '' }],
  }).select('id surname_id').lean();
  if (!missing.length) return 0;

  const ids = [...new Set(missing.map((g) => g.surname_id).filter(Boolean))];
  const surnames = ids.length
    ? await Surname.find({ id: { $in: ids } }).select('id name').lean()
    : [];
  const nameOf = Object.fromEntries(surnames.map((s) => [s.id, s.name || '']));

  let updated = 0;
  for (const g of missing) {
    const surnameName = nameOf[g.surname_id] || '';
    if (!surnameName) continue;
    await Genealogy.updateOne({ id: g.id }, { $set: { surname_name: surnameName } });
    updated += 1;
  }
  if (updated) console.log(`[db] 已补齐 ${updated} 部谱书的姓氏`);
  return updated;
}
