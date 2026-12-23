import { Person, Genealogy } from '../models/index.js';
import { splitPersonName } from './personName.js';

export async function ensurePersonNames() {
  const persons = await Person.find({
    $or: [
      { surname: { $exists: false } },
      { surname: '' },
      { given_name: { $exists: false } },
      { given_name: '' },
    ],
  }).lean();
  if (!persons.length) return 0;

  const gids = [...new Set(persons.map((p) => p.genealogy_id).filter(Boolean))];
  const genealogies = gids.length
    ? await Genealogy.find({ id: { $in: gids } }).select('id surname_name').lean()
    : [];
  const surnameOf = Object.fromEntries(genealogies.map((g) => [g.id, g.surname_name || '']));

  let updated = 0;
  for (const p of persons) {
    const split = splitPersonName(p.name, surnameOf[p.genealogy_id] || p.surname || '');
    if (!split.surname || !split.given_name) continue;
    await Person.updateOne(
      { id: p.id },
      { $set: { surname: split.surname, given_name: split.given_name, name: split.name } }
    );
    updated += 1;
  }
  if (updated) console.log(`[db] 已拆分 ${updated} 个人物的姓与名`);
  return updated;
}
