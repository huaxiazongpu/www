import { Genealogy, Hall, User } from '../models/index.js';

const DEMO_HALL_ID = 'h-he-dunben';

const DEMO_REVISIONS = [
  { edition: '初修', year: '1772', editor: '', note: '清乾隆三十七年立谱，同时定下敦本堂堂号、祠规与祠田。', pdf: '', filename: '' },
  { edition: '续修', year: '1875', editor: '', note: '光绪元年续修，添入何家渡一股的世系分图与墓志祠记。', pdf: '', filename: '' },
  { edition: '再续', year: '1923', editor: '', note: '民国十二年补录近代族人，谱牒由本股自行保管。', pdf: '', filename: '' },
  { edition: '整理本', year: '2024', editor: '', note: '按旧谱逐卷录入，做成可检索的整理本，保留原卷页出处。', pdf: '', filename: '' },
];

export async function ensureDemoHall() {
  const existing = await Hall.findOne({ id: DEMO_HALL_ID });
  const owner = await User.findOne({ username: '演示族长' });
  if (owner?.id) {
    await Genealogy.updateMany(
      { owner_id: { $in: ['', null] }, id: { $not: /^g-/ } },
      { $set: { owner_id: String(owner.id) } }
    );
  }
  if (existing) {
    if (!(existing.revisions || []).length) {
      existing.revisions = DEMO_REVISIONS;
      await existing.save();
    }
    return existing;
  }
  const hall = await Hall.create({
    id: DEMO_HALL_ID,
    name: '怀宁何氏宗祠',
    hall_name: '敦本堂',
    place: '安徽怀宁 · 何家渡',
    founded: '清乾隆年间立祠',
    intro: [
      '何氏宗祠在何家渡村东，堂号敦本堂。祠堂两进，前厅议事，后厅供列祖牌位。旧谱里「墓志与祠记」一卷记着祠田、祠规和历次修祠的缘由，是这一支族人认祖归宗的地方。',
      '敦本堂取「敦本务本」的意思。族里婚丧、分家、评理，从前都要到祠堂当着众人说清楚。如今人各在一方，祠堂更像一处把散开的资料收拢起来的地方：谱牒、照片、先人的事迹，都归到一处。',
    ].join('\n\n'),
    genealogy_id: 'he-2024',
    photos: [
      { type: 'photo', src: '/hall/family.png', title: '祠前合影', note: '何家渡股族人在祠前合影（示意）', poster: '' },
      { type: 'photo', src: '/hall/portrait.png', title: '先人肖像', note: '何廷芳（字兰谷）肖像（示意）', poster: '' },
      { type: 'photo', src: '/hall/genealogy-page.png', title: '谱牒书影', note: '怀宁何氏族谱卷三书影（示意）', poster: '' },
    ],
    videos: [
      { type: 'video', src: '/hall/family-story.mp4', title: '家族旧影', note: '祠堂与家族影像短片（示意）', poster: '/hall/family.png' },
    ],
    events: [
      { year: '1772', title: '初修族谱', detail: '清乾隆三十七年立谱，同时定下敦本堂堂号、祠规与祠田。' },
      { year: '1875', title: '续修', detail: '光绪元年续修，添入何家渡一股的世系分图与墓志祠记。' },
      { year: '1923', title: '再续', detail: '民国十二年补录近代族人，谱牒由本股自行保管。' },
      { year: '2024', title: '整理本成稿', detail: '按旧谱逐卷录入，做成可检索的整理本，保留原卷页出处。' },
      { year: '2026', title: '公开浏览', detail: '本站上线，已发布的谱按姓氏、世系和人物对外公开。' },
    ],
    news: [
      {
        date: '2026-12-10',
        tag: '站点',
        title: '公开谱库上线，先开放何氏怀宁一股',
        summary: '按姓氏、谱书、世系三层浏览，人物页能看照片、出处和亲属关系，无需登录。',
      },
      {
        date: '2026-11-28',
        tag: '修谱',
        title: '《怀宁何氏族谱·何家渡股》2024 整理本发布',
        summary: '本次整理补入行传与墓志祠记，旧版次保留，改动处标注了来源卷页。',
      },
      {
        date: '2026-11-20',
        tag: '资料',
        title: '新增何廷芳自传与家族合影',
        summary: '自传由本人自述整理，合影与肖像挂在人物页，可点开看大图。',
      },
    ],
    status: 'published',
    visibility: 'public',
    revisions: DEMO_REVISIONS,
    version_no: 1,
    owner_id: owner ? String(owner.id) : '',
  });
  console.log('[hall] 已写入演示祠堂：怀宁何氏宗祠 · 敦本堂');
  return hall;
}
