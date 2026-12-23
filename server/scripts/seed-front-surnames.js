import mongoose from 'mongoose';
import { connectDB } from '../src/db/connect.js';
import { Surname, Genealogy, Person, Relation, Source } from '../src/models/index.js';

const volumes = [
  { no: 1, title: '谱序与凡例', pages: 12 },
  { no: 2, title: '世系总图', pages: 24 },
  { no: 3, title: '世系分图', pages: 36 },
  { no: 4, title: '人物传记', pages: 18 },
];

const families = [
  {
    surname: { id: 'ma', name: '马', slug: 'ma', hall: '扶风堂' },
    genealogy: {
      id: 'ma-2024',
      name: '怀宁马氏族谱',
      branch: '本股',
      place: '安徽怀宁',
      era: '清光绪间旧谱',
    },
    people: [
      { seq: '0001', name: '马文渊', alias: '字静川', birth_year: 1812, death_year: 1876, rank: '始迁祖', spouse: '配李氏', father: null },
      { seq: '0002', name: '马承祖', alias: '字绍先', birth_year: 1840, death_year: 1901, rank: '行一', spouse: '配周氏', father: '0001' },
      { seq: '0003', name: '马廷芳', alias: '字兰阶', birth_year: 1868, death_year: 1932, rank: '行一', spouse: '配陈氏', father: '0002' },
      { seq: '0004', name: '马廷玉', alias: '字润之', birth_year: 1872, death_year: 1938, rank: '行二', spouse: '配王氏', father: '0002' },
    ],
  },
  {
    surname: { id: 'hong', name: '洪', slug: 'hong', hall: '敦煌堂' },
    genealogy: {
      id: 'hong-2024',
      name: '怀宁洪氏族谱',
      branch: '本股',
      place: '安徽怀宁',
      era: '清光绪间旧谱',
    },
    people: [
      { seq: '0001', name: '洪文渊', alias: '字静川', birth_year: 1815, death_year: 1879, rank: '始迁祖', spouse: '配吴氏', father: null },
      { seq: '0002', name: '洪承祖', alias: '字绍先', birth_year: 1843, death_year: 1904, rank: '行一', spouse: '配郑氏', father: '0001' },
      { seq: '0003', name: '洪廷芳', alias: '字兰阶', birth_year: 1870, death_year: 1935, rank: '行一', spouse: '配黄氏', father: '0002' },
      { seq: '0004', name: '洪廷玉', alias: '字润之', birth_year: 1874, death_year: 1940, rank: '行二', spouse: '配徐氏', father: '0002' },
    ],
  },
  {
    surname: { id: 'lang', name: '郎', slug: 'lang', hall: '中山堂' },
    genealogy: {
      id: 'lang-2024',
      name: '怀宁郎氏族谱',
      branch: '本股',
      place: '安徽怀宁',
      era: '清光绪间旧谱',
    },
    people: [
      { seq: '0001', name: '郎文渊', alias: '字静川', birth_year: 1818, death_year: 1881, rank: '始迁祖', spouse: '配孙氏', father: null },
      { seq: '0002', name: '郎承祖', alias: '字绍先', birth_year: 1846, death_year: 1907, rank: '行一', spouse: '配赵氏', father: '0001' },
      { seq: '0003', name: '郎廷芳', alias: '字兰阶', birth_year: 1873, death_year: 1937, rank: '行一', spouse: '配钱氏', father: '0002' },
      { seq: '0004', name: '郎廷玉', alias: '字润之', birth_year: 1877, death_year: 1942, rank: '行二', spouse: '配冯氏', father: '0002' },
    ],
  },
];

function personId(gid, seq) {
  return `p-${gid}-${seq}`;
}

async function main() {
  await connectDB();

  for (const family of families) {
    const { surname, genealogy, people } = family;
    await Surname.updateOne(
      { id: surname.id },
      { $set: { ...surname, book_count: 1 } },
      { upsert: true }
    );

    await Genealogy.updateOne(
      { id: genealogy.id },
      {
        $set: {
          ...genealogy,
          surname_id: surname.id,
          surname_name: surname.name,
          version: '2024 整理本',
          editor: surname.name + '氏宗谱整理小组',
          source_type: '转录本',
          description: '怀宁' + surname.name + '氏本股试修谱，含世系与人物条目。',
          volumes,
          visibility: 'public',
          status: 'published',
          version_no: 1,
        },
      },
      { upsert: true }
    );

    for (const p of people) {
      const id = personId(genealogy.id, p.seq);
      await Person.updateOne(
        { id },
        {
          $set: {
            id,
            genealogy_id: genealogy.id,
            branch: genealogy.branch,
            surname: surname.name,
            given_name: p.name.startsWith(surname.name) ? p.name.slice(surname.name.length) : p.name,
            name: p.name,
            alias: [p.alias],
            gender: 'male',
            birth_year: p.birth_year,
            death_year: p.death_year,
            native_place: genealogy.place,
            rank: p.rank,
            spouse: p.spouse,
            bio: `${p.name}，${p.alias}，${p.birth_year}—${p.death_year}。${genealogy.place}${surname.name}氏${genealogy.branch}所载，生平以耕读传家。`,
            visibility: 'public',
            status: 'published',
            version: 1,
          },
        },
        { upsert: true }
      );
      await Source.updateOne(
        { id: 'src-' + id },
        {
          $set: {
            id: 'src-' + id,
            person_id: id,
            genealogy_id: genealogy.id,
            vol: '卷三',
            page: '十二',
            quote: '世系分图',
          },
        },
        { upsert: true }
      );
    }

    for (const p of people) {
      if (!p.father) continue;
      const childId = personId(genealogy.id, p.seq);
      const fatherId = personId(genealogy.id, p.father);
      await Relation.deleteMany({
        genealogy_id: genealogy.id,
        $or: [
          { from: childId, type: 'father' },
          { from: fatherId, to: childId, type: 'son' },
        ],
      });
      await Relation.create([
        { from: childId, to: fatherId, type: 'father', genealogy_id: genealogy.id },
        { from: fatherId, to: childId, type: 'son', genealogy_id: genealogy.id },
      ]);
    }

    console.log('seeded', surname.name, genealogy.id, people.length);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
