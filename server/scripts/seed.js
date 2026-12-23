import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../src/db/connect.js';
import bcrypt from 'bcryptjs';
import { User, Surname, Genealogy, Person, Relation, Source } from '../src/models/index.js';
import { toPersonId, newUserId } from '../src/utils/ids.js';
import { ensureDemoHall } from '../src/utils/ensureDemoHall.js';
import { splitPersonName } from '../src/utils/personName.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, '../../../demo/data');

function load(name) {
  const file = path.join(dataDir, name);
  if (!fs.existsSync(file)) throw new Error(`找不到数据文件: ${file}`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

async function upsertById(Model, docs, idKey) {
  const ops = docs.map((doc) => ({
    updateOne: {
      filter: { [idKey]: doc[idKey] },
      update: { $set: doc },
      upsert: true,
    },
  }));
  if (!ops.length) return 0;
  await Model.bulkWrite(ops, { ordered: false });
  return ops.length;
}

async function main() {
  await connectDB();

  const surnames = load('surnames.json');
  const genealogies = load('genealogies.json');
  // demo 数据是旧式人物 ID（<谱id>-p0001），入库前统一转成 p- 开头，保持与线上一致
  const persons = load('persons.json').map((p) => ({ ...p, id: toPersonId(p.id) }));
  // demo 里 father 是「父 → 子」，动态站约定 father 是「子 → 父」。入库时对调方向。
  const relations = load('relations.json').map((r) => {
    const from = toPersonId(r.from);
    const to = toPersonId(r.to);
    if (r.type === 'father' || r.type === 'son' || r.type === 'mother' || r.type === 'daughter') {
      return { ...r, from: to, to: from };
    }
    return { ...r, from, to };
  });
  const sources = load('sources.json').map((s) => ({
    ...s,
    id: s.id && s.id.startsWith('src-') ? 'src-' + toPersonId(s.id.slice(4)) : s.id,
    person_id: toPersonId(s.person_id),
  }));

  // 谱书、人物补齐契约字段后再入库；demo 数据本身已是 published/public
  const surnameNameById = Object.fromEntries(surnames.map((s) => [s.id, s.name || '']));
  const genealogyDocs = genealogies.map((g) => ({
    ...g,
    surname_name: g.surname_name || surnameNameById[g.surname_id] || '',
    status: g.status || 'published',
    visibility: g.visibility || 'public',
    version_no: g.version_no || 1,
  }));
  const surnameOfGenealogy = Object.fromEntries(genealogyDocs.map((g) => [g.id, g.surname_name || '']));
  const personDocs = persons.map((p) => {
    const split = splitPersonName(p.name, surnameOfGenealogy[p.genealogy_id] || '');
    return {
      ...p,
      surname: split.surname,
      given_name: split.given_name,
      name: split.name,
      status: p.status || 'published',
      visibility: p.visibility || 'public',
      version: p.version || 1,
    };
  });

  const counts = {
    surnames: await upsertById(Surname, surnames, 'id'),
    genealogies: await upsertById(Genealogy, genealogyDocs, 'id'),
    persons: await upsertById(Person, personDocs, 'id'),
    sources: await upsertById(Source, sources, 'id'),
  };

  const relOps = relations.map((r) => ({
    updateOne: {
      filter: { from: r.from, to: r.to, type: r.type, genealogy_id: r.genealogy_id },
      update: { $set: r },
      upsert: true,
    },
  }));
  if (relOps.length) await Relation.bulkWrite(relOps, { ordered: false });
  counts.relations = relOps.length;

  const demoUsername = '演示族长';
  let demoUser = await User.findOne({ username: demoUsername });
  if (!demoUser) {
    demoUser = await User.create({
      id: newUserId(),
      username: demoUsername,
      password_hash: await bcrypt.hash('Demo123456', 10),
      display_name: '演示族长',
      role: 'member',
    });
    console.log('[seed] 已创建演示账号：演示族长 / Demo123456');
  } else {
    console.log('[seed] 演示账号已存在：演示族长 / Demo123456');
  }

  await ensureDemoHall();

  console.log('[seed] 导入完成（幂等，重复运行不会重复插入）:');
  console.log(' ', JSON.stringify(counts));
  console.log('  库内实际数量:', JSON.stringify({
    surnames: await Surname.countDocuments(),
    genealogies: await Genealogy.countDocuments(),
    persons: await Person.countDocuments(),
    relations: await Relation.countDocuments(),
    sources: await Source.countDocuments(),
  }));
}

main()
  .catch((err) => {
    console.error('[seed] 失败:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
