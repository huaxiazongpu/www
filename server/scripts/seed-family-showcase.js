import mongoose from 'mongoose';
import { connectDB } from '../src/db/connect.js';
import { Person, Relation, Source, Comment } from '../src/models/index.js';

function photo(src, title, note = '历史人物示意画像') {
  return { type: 'photo', src, title, note };
}

const heTingfang = {
  bio: [
    '何廷芳，字兰谷，承祖长子。少时从塾师读，后帮着料理家务，未仕。原谱称其“性温厚，处族中以公”，修谱时曾参与校对卷二、卷三。',
    '配刘氏，生二子：绍庭、绍棠。绍庭一支居本村，绍棠后迁邻县，两支世系在卷三分图另列。晚年帮着族里办祠祭、写契据，乡里遇到争执也常请他到场。',
  ].join('\n'),
  memoir: [
    '我名廷芳，字兰谷。少时家贫，父亲绳武公命我从塾师读，晨昏定省之外，手不释卷。二十岁后家中事务渐繁，我便替父亲料理族中往来文书，科举也就此搁下。旁人替我惋惜，我倒不觉得——族里修谱、祠中祭祀、邻里评理，哪一件不要人写几行字？',
    '光绪七年修谱，我参与校对卷二、卷三。逐字核对生卒、婚配、迁移，常有为一字争半日的时候。有人嫌我太执，我说谱是给后人看的，错一个字，后人便寻不着根。',
    '一生无甚功名，只盼两个儿子守本分、读点书，不要把何家渡这一支断在我手上。',
  ].join('\n'),
  media: [
    { type: 'photo', src: '/uploads/何/portrait.png', title: '何廷芳肖像', note: '约 1880 年' },
    { type: 'photo', src: '/uploads/何/family.png', title: '何家渡家族合影', note: '约 1890 年' },
    { type: 'photo', src: '/uploads/何/genealogy-page.png', title: '族谱卷四 · 人物传记页', note: '原谱书影' },
    { type: 'video', src: '/uploads/何/family-story.mp4', title: '家族影像（示意短片）', note: '以肖像与合影合成的演示片段', poster: '/uploads/何/family.png' },
  ],
};

const sources = [
  { id: 'src-p-he-2024-0009', vol: '卷三 · 世系分图', page: '第十二页', quote: '右起第三行' },
  { id: 'src-p-he-2024-0009-bio', vol: '卷四 · 人物传记', page: '第八页', quote: '全页' },
  { id: 'src-p-he-2024-0009-zong', vol: '卷二 · 世系总图', page: '第二十四页', quote: '承祖支' },
  { id: 'src-p-he-2024-0009-oral', vol: '自述与评价', page: '', quote: '族人口传，1998 年整理' },
];

const comments = [
  {
    id: 'cm-he-tingfang-1',
    author_name: '何绍庭',
    relation: '长子',
    text: '父亲管族里的事，从不说自己累。修谱那年冬天，他夜里就着油灯核稿，眼睛熬红了也不肯歇。',
    source: '口述，1998 年整理',
    created_at: new Date('1998-03-03T10:00:00+08:00'),
  },
  {
    id: 'cm-he-tingfang-2',
    author_name: '何廷玉',
    relation: '弟',
    text: '兄长性子温，却有几分执拗。谱上一个生卒年对不上，他能翻遍旧契去找。',
    source: '族谱附记',
    created_at: new Date('1998-03-02T10:00:00+08:00'),
  },
  {
    id: 'cm-he-tingfang-3',
    author_name: '何承业',
    relation: '族中长辈',
    text: '兰谷办事公道。村里两家争地界，都愿意请他写个字据，他写完了还要念给两边听。',
    source: '族人口传',
    created_at: new Date('1998-03-01T10:00:00+08:00'),
  },
];

const relatives = [
  {
    id: 'p-s-hist-hezhen',
    name: '何桢',
    alias: ['字元干', '一作何祯'],
    gender: 'male',
    birth_year: 192,
    death_year: 272,
    native_place: '庐江灊县',
    rank: '雩娄侯',
    bio: '何桢，一作何祯，字元干，庐江灊县人。曹魏历扬州别驾、弘农太守、幽州刺史、廷尉，入晋官至尚书、光禄大夫，封雩娄侯。后世尊为庐江堂何氏发祥祖。父何他早卒，桢幼依舅氏，以缚笔织扇自给，后以文才见知于魏明帝。子三人：龛、勖、恽。',
    memoir: '少贫力学，名驰淮泗。入仕以后，惟愿把淮南将士安顿下来，把旧君之礼讲清楚。',
    media: [photo('/uploads/何/hezhen-portrait.jpg', '何桢画像')],
  },
  {
    id: 'p-s-hist-heta',
    name: '何他',
    alias: ['字文奇'],
    gender: 'male',
    native_place: '庐江灊县',
    bio: '何他，字文奇。据《何桢别传》，有俊才而早卒。何桢在孕而孤，生后依舅氏成长。另有谱牒记何桢父为何昌，两说并存。',
    media: [photo('/uploads/何/heta-portrait.jpg', '何他画像')],
  },
  {
    id: 'p-s-hist-hekan',
    name: '何龛',
    alias: [],
    gender: 'male',
    native_place: '庐江灊县',
    rank: '后将军',
    bio: '何龛，何桢长子。西晋时官至后将军，曾任护东夷校尉，主持东北边事。',
    media: [photo('/uploads/何/hekan-portrait.jpg', '何龛画像')],
  },
  {
    id: 'p-s-hist-hexu',
    name: '何勖',
    alias: [],
    gender: 'male',
    native_place: '庐江灊县',
    rank: '车骑将军',
    bio: '何勖，何桢次子，何龛之弟。西晋时官至车骑将军。',
    media: [photo('/uploads/何/hexu-portrait.jpg', '何勖画像')],
  },
  {
    id: 'p-s-hist-heyun',
    name: '何恽',
    alias: [],
    gender: 'male',
    native_place: '庐江灊县',
    rank: '豫州刺史',
    bio: '何恽，何桢第三子，何勖之弟。官至豫州刺史。孙何充为东晋名相。',
    media: [photo('/uploads/何/heyun-portrait.jpg', '何恽画像')],
  },
  {
    id: 'p-s-hist-zhugegui',
    name: '诸葛珪',
    alias: ['字君贡'],
    gender: 'male',
    native_place: '琅琊阳都',
    bio: '诸葛珪，字君贡，琅琊阳都人。东汉末为泰山郡丞。子三人：瑾、亮、均。',
    media: [photo('/uploads/诸葛/zhuge-gui-portrait.jpg', '诸葛珪画像')],
  },
  {
    id: 'p-s-hist-zhugejin',
    name: '诸葛瑾',
    alias: ['字子瑜'],
    gender: 'male',
    birth_year: 174,
    death_year: 241,
    native_place: '琅琊阳都',
    bio: '诸葛瑾，字子瑜，诸葛亮之兄。东汉末避乱江东，仕孙吴，官至大将军、左都护，领豫州牧。',
    media: [photo('/uploads/诸葛/zhuge-jin-portrait.jpg', '诸葛瑾画像')],
  },
  {
    id: 'p-s-hist-zhugejun',
    name: '诸葛均',
    alias: [],
    gender: 'male',
    native_place: '琅琊阳都',
    bio: '诸葛均，诸葛亮之弟。随兄寓居南阳，后仕蜀汉，官至长水校尉。',
    media: [photo('/uploads/诸葛/zhuge-jun-portrait.jpg', '诸葛均画像')],
  },
  {
    id: 'p-s-hist-like',
    name: '李客',
    alias: [],
    gender: 'male',
    native_place: '绵州昌隆',
    bio: '李客，李白之父。范传正《李公新墓碑》称其“以逋其邑，遂以客为名”，神龙初潜还广汉，高卧云林，不求禄仕。子女有李白、李月圆。',
    media: [photo('/uploads/李/li-ke-portrait.jpg', '李客画像')],
  },
  {
    id: 'p-s-hist-liyueyuan',
    name: '李月圆',
    alias: [],
    gender: 'female',
    native_place: '绵州昌隆',
    bio: '李月圆，李白之妹。李白家世记载简略，妹名见于后世整理的亲属表。',
    media: [photo('/uploads/李/li-yueyuan-portrait.jpg', '李月圆画像')],
  },
  {
    id: 'p-s-hist-liboqin',
    name: '李伯禽',
    alias: [],
    gender: 'male',
    native_place: '绵州昌隆',
    bio: '李伯禽，李白之子。贞元间尚在，范传正访其后人时，伯禽已卒。',
    media: [photo('/uploads/李/li-boqin-portrait.jpg', '李伯禽画像')],
  },
  {
    id: 'p-s-hist-suxun',
    name: '苏洵',
    alias: ['字明允', '号老泉'],
    gender: 'male',
    birth_year: 1009,
    death_year: 1066,
    native_place: '眉州眉山',
    bio: '苏洵，字明允，号老泉，眉州眉山人。北宋文学家，与子苏轼、苏辙合称三苏，同列唐宋八大家。',
    media: [photo('/uploads/苏/su-xun-portrait.jpg', '苏洵画像')],
  },
  {
    id: 'p-s-hist-suzhe',
    name: '苏辙',
    alias: ['字子由', '号颍滨遗老'],
    gender: 'male',
    birth_year: 1039,
    death_year: 1112,
    native_place: '眉州眉山',
    bio: '苏辙，字子由，苏轼之弟。北宋文学家，唐宋八大家之一，官至门下侍郎。',
    media: [photo('/uploads/苏/su-zhe-portrait.jpg', '苏辙画像')],
  },
  {
    id: 'p-s-hist-simatan',
    name: '司马谈',
    alias: [],
    gender: 'male',
    death_year: -110,
    native_place: '左冯翊夏阳',
    bio: '司马谈，司马迁之父。西汉太史令，临终嘱子续成史书。父司马喜，子司马迁。史籍未另载其他儿子。',
    media: [photo('/uploads/司马/sima-tan-portrait.jpg', '司马谈画像')],
  },
  {
    id: 'p-s-hist-simalin',
    name: '司马临',
    alias: ['字与仲'],
    gender: 'male',
    native_place: '左冯翊夏阳',
    bio: '司马临，字与仲，司马迁长子。传说后改姓冯。与弟司马观为兄弟。',
    media: [photo('/uploads/司马/sima-lin-portrait.jpg', '司马临画像')],
  },
  {
    id: 'p-s-hist-simaguan',
    name: '司马观',
    alias: ['字何求'],
    gender: 'male',
    native_place: '左冯翊夏阳',
    bio: '司马观，字何求，司马迁次子。传说后改姓同。与兄司马临为兄弟。',
    media: [photo('/uploads/司马/sima-guan-portrait.jpg', '司马观画像')],
  },
];

const fatherLinks = [
  ['p-s-hist-hezhen', 'p-s-hist-heta'],
  ['p-s-hist-hekan', 'p-s-hist-hezhen'],
  ['p-s-hist-hexu', 'p-s-hist-hezhen'],
  ['p-s-hist-heyun', 'p-s-hist-hezhen'],
  ['p-s-hist-zhuge', 'p-s-hist-zhugegui'],
  ['p-s-hist-zhugejin', 'p-s-hist-zhugegui'],
  ['p-s-hist-zhugejun', 'p-s-hist-zhugegui'],
  ['p-s-hist-libai', 'p-s-hist-like'],
  ['p-s-hist-liyueyuan', 'p-s-hist-like'],
  ['p-s-hist-liboqin', 'p-s-hist-libai'],
  ['p-s-hist-sushi', 'p-s-hist-suxun'],
  ['p-s-hist-suzhe', 'p-s-hist-suxun'],
  ['p-s-hist-simaqian', 'p-s-hist-simatan'],
  ['p-s-hist-simalin', 'p-s-hist-simaqian'],
  ['p-s-hist-simaguan', 'p-s-hist-simaqian'],
];

async function upsertPerson(item) {
  await Person.updateOne(
    { id: item.id },
    {
      $set: {
        ...item,
        genealogy_id: '',
        kind: 'ancestor',
        visibility: 'public',
        status: 'published',
        version: 1,
      },
    },
    { upsert: true }
  );
  console.log('person', item.id, item.name);
}

async function linkFather(childId, fatherId) {
  await Relation.deleteMany({ from: childId, type: 'father' });
  await Relation.deleteMany({ to: childId, type: 'son' });
  await Relation.create([
    { from: childId, to: fatherId, type: 'father', genealogy_id: '' },
    { from: fatherId, to: childId, type: 'son', genealogy_id: '' },
  ]);
}

async function main() {
  await connectDB();

  const he = await Person.updateOne(
    { id: 'p-he-2024-0009' },
    {
      $set: {
        bio: heTingfang.bio,
        memoir: heTingfang.memoir,
        media: heTingfang.media,
        alias: ['字兰谷'],
        rank: '行一',
        spouse: '配刘氏',
        native_place: '安徽怀宁何家渡',
        visibility: 'public',
        status: 'published',
      },
    }
  );
  if (!he.matchedCount) throw new Error('找不到何廷芳');
  console.log('updated 何廷芳');

  await Source.deleteMany({ person_id: 'p-he-2024-0009' });
  await Source.insertMany(
    sources.map((s) => ({
      ...s,
      person_id: 'p-he-2024-0009',
      genealogy_id: 'he-2024',
    }))
  );
  console.log('sources', sources.length);

  for (const c of comments) {
    await Comment.collection.updateOne(
      { id: c.id },
      {
        $set: {
          ...c,
          person_id: 'p-he-2024-0009',
          author_id: 'demo',
          updated_at: c.created_at,
        },
      },
      { upsert: true }
    );
  }
  console.log('comments', comments.length);

  for (const item of relatives) await upsertPerson(item);

  await Person.updateOne(
    { id: 'p-s-hist-zhuge' },
    { $set: { bio: '诸葛亮，字孔明，琅琊阳都人。父诸葛珪，兄诸葛瑾，弟诸葛均。三国蜀汉丞相，辅刘备、刘禅两朝。后世称其忠慎勤勉，《出师表》为人所熟知。' } }
  );
  await Person.updateOne(
    { id: 'p-s-hist-libai' },
    { $set: { bio: '李白，字太白，号青莲居士。父李客，妹李月圆，子李伯禽。唐代诗人，诗风豪放飘逸，与杜甫并称李杜。存诗近千首，名篇有《将进酒》《蜀道难》等。' } }
  );
  await Person.updateOne(
    { id: 'p-s-hist-sushi' },
    { $set: { bio: '苏轼，字子瞻，号东坡居士，眉州眉山人。父苏洵，弟苏辙。北宋文学家、书画家，唐宋八大家之一。诗文、词、书法皆有高名。' } }
  );
  await Person.updateOne(
    { id: 'p-s-hist-simaqian' },
    { $set: { bio: '司马迁，字子长，左冯翊夏阳人。父司马谈，子司马临、司马观。西汉史学家，继父职为太史令，撰《史记》，开创纪传体通史。' } }
  );

  for (const [childId, fatherId] of fatherLinks) {
    await linkFather(childId, fatherId);
    console.log('father', childId, '->', fatherId);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
