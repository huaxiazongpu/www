/**
 * 修姓氏同音冲突：重建 surnames 索引。
 * - 旧 slug_1 是 unique → 同音姓（何/贺/赫/和）插不进去，必须删掉。
 * - name 加 unique → 用汉字做真正的唯一键。
 * - slug 改为普通索引 → 可重复，作检索别名。
 * 幂等，可重复跑。
 */
import { connectDB } from '../src/db/connect.js';
import { Surname } from '../src/models/index.js';
import mongoose from 'mongoose';

await connectDB();

const col = Surname.collection;
const before = await col.getIndexes();
console.log('[迁移前索引]', Object.keys(before).join(', '));

// 1) 删掉 slug 的唯一索引（若存在）
if (before.slug_1) {
  const isUnique = before.slug_1.unique === true;
  try {
    await col.dropIndex('slug_1');
    console.log('已删除 slug_1 索引' + (isUnique ? '（原为 unique）' : ''));
  } catch (e) {
    console.log('删除 slug_1 跳过:', e.code || e.message);
  }
}

// 2) 按新模型同步索引：name 唯一、slug 普通、id 唯一
await Surname.syncIndexes();
const after = await col.getIndexes();
console.log('[迁移后索引]', JSON.stringify(after, null, 1));

// 3) 自检：插入 4 个同拼音不同汉字的姓，验证能共存，再删掉
const testNames = [
  { id: 'TMP_HE1', name: '__测试何', slug: 'he' },
  { id: 'TMP_HE2', name: '__测试贺', slug: 'he' },
  { id: 'TMP_HE3', name: '__测试赫', slug: 'he' },
  { id: 'TMP_HE4', name: '__测试和', slug: 'he' },
];
try {
  await Surname.insertMany(testNames);
  const hit = await Surname.find({ slug: 'he' }).lean();
  const testHit = hit.filter((x) => x.id.startsWith('TMP_'));
  console.log('同音姓共存测试:', testHit.length === 4 ? '通过（4 个 he 都能存）' : '失败(' + testHit.length + ')');
  await Surname.deleteMany({ id: { $in: testNames.map((x) => x.id) } });
  console.log('测试数据已清理');
} catch (e) {
  console.log('同音姓共存测试失败:', e.message);
  await Surname.deleteMany({ id: { $in: testNames.map((x) => x.id) } });
}

await mongoose.disconnect();
