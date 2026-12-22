import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB } from '../src/db/connect.js';
import { Person } from '../src/models/index.js';
import mongoose from 'mongoose';

const here = path.dirname(fileURLToPath(import.meta.url));
const mediaDir = path.resolve(here, '../../../demo/assets/media');
const uploadsDir = path.resolve(here, '../uploads');

function copyInto(surname, filename) {
  const src = path.join(mediaDir, filename);
  if (!fs.existsSync(src)) throw new Error('找不到素材: ' + src);
  const dir = path.join(uploadsDir, surname);
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, filename);
  fs.copyFileSync(src, dest);
  return '/uploads/' + surname + '/' + filename;
}

const hePortrait = () => copyInto('何', 'portrait.png');
const heFamily = () => copyInto('何', 'family.png');
const hePage = () => copyInto('何', 'genealogy-page.png');
const heVideo = () => copyInto('何', 'family-story.mp4');
const wangFemale = () => copyInto('王', 'demo-female.png');
const wangFemaleVideo = () => copyInto('王', 'demo-female.mp4');
const wangFemaleCover = () => copyInto('王', 'demo-female-cover.jpg');
const wangMale = () => copyInto('王', 'demo-male.png');
const wangMaleVideo = () => copyInto('王', 'demo-male.mp4');
const wangMaleCover = () => copyInto('王', 'demo-male-cover.jpg');
const liMale = () => copyInto('李', 'demo-male.png');
const zhangMale = () => copyInto('张', 'demo-male.png');
const heAncestor = () => copyInto('何', 'family.png');

const people = [
  {
    id: 'p-he-2024-0009',
    memoir: '我是何廷芳，字兰谷。少时随父在何家渡读书，后来在族中帮忙校对谱稿。能记下的，无非耕读、祭祀和修谱这几件事。',
    media: () => [
      { type: 'photo', src: hePortrait(), title: '何廷芳肖像', note: '约 1880 年' },
      { type: 'photo', src: heFamily(), title: '何家渡家族合影', note: '约 1890 年' },
      { type: 'photo', src: hePage(), title: '族谱卷四人物传记页', note: '原谱书影' },
      { type: 'video', src: heVideo(), title: '家族影像', note: '示意短片', poster: '/uploads/何/family.png' },
    ],
  },
  {
    id: 'p-wang-2024-0001',
    memoir: '我是王碧云。家里以耕读为本，谱上只记下生卒和配氏，照片是后来补上的。',
    media: () => [
      { type: 'photo', src: wangFemale(), title: '王碧云肖像', note: '女版演示肖像' },
      { type: 'video', src: wangFemaleVideo(), title: '王碧云影像', note: '示意短片', poster: wangFemaleCover() },
    ],
  },
  {
    id: 'p-wang-2024-0002',
    memoir: '我是王寿岩。岳西中股人，平生在乡里耕读，没有出仕。',
    media: () => [
      { type: 'photo', src: wangMale(), title: '王寿岩肖像', note: '男版演示肖像' },
      { type: 'video', src: wangMaleVideo(), title: '王寿岩影像', note: '示意短片', poster: wangMaleCover() },
    ],
  },
  {
    id: 'p-mxy4yv5m-6983-000000000001',
    bio: '李德厚，生于 1860 年。李氏试修谱开篇人物，子三人：长庚、长明、长兴。',
    memoir: '我是李德厚。这一支先从我这一辈记起，后面的子孙再慢慢补全。',
    native_place: '安徽怀宁',
    spouse: '配某氏',
    media: () => [
      { type: 'photo', src: liMale(), title: '李德厚肖像', note: '试修谱人物肖像' },
    ],
  },
  {
    id: 'p-zhang-2024-0001',
    memoir: '我是张文渊。宿松西房人，谱上记耕读传家。',
    media: () => [
      { type: 'photo', src: zhangMale(), title: '张文渊肖像', note: '男版演示肖像' },
    ],
  },
  {
    id: 'p-s-mxyaxae0-d1ac2a',
    media: () => [
      { type: 'photo', src: heAncestor(), title: '祖先旧照', note: '独立人物档案照片，按姓存入 uploads/何' },
    ],
  },
];

async function main() {
  await connectDB();
  for (const item of people) {
    const patch = { media: item.media() };
    if (item.bio) patch.bio = item.bio;
    if (item.memoir) patch.memoir = item.memoir;
    if (item.native_place) patch.native_place = item.native_place;
    if (item.spouse) patch.spouse = item.spouse;
    const r = await Person.updateOne({ id: item.id }, { $set: patch });
    if (!r.matchedCount) throw new Error('找不到人物 ' + item.id);
    console.log('updated', item.id);
  }
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
