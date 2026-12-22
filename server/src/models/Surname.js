import mongoose from 'mongoose';

const { Schema } = mongoose;

// 姓氏编码：以汉字 name 为唯一权威标识，拼音 slug 只是检索别名（可重复）。
// 同音姓（何/贺/赫/和 都读 he）各有不同汉字，都能入库，用 slug=he 能一并查到。
const surnameSchema = new Schema(
  {
    // 稳定编码，对外标识。历史数据是拼音（he/wang...），保留不动；
    // 新增同音姓时用汉字码点生成（如 S4F55=何），与拼音解耦。
    id: { type: String, required: true, unique: true, index: true },
    // 汉字姓氏——真正的唯一键：何 ≠ 贺 ≠ 赫 ≠ 和
    name: { type: String, required: true, unique: true, trim: true },
    // 拼音检索别名，可重复：he 可同时命中何、贺、赫、和
    slug: { type: String, required: true, trim: true, lowercase: true, index: true },
    hall: { type: String, trim: true, default: '' },
    book_count: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'surnames' }
);

export const Surname = mongoose.model('Surname', surnameSchema);

// 为同音姓生成稳定、唯一的 id：S + 汉字码点大写十六进制。
// 例：何 U+4F55 → S4F55；贺 U+8D3A → S8D3A。汉字不同则码点不同，天然不撞。
export function surnameCode(name) {
  const ch = String(name || '').trim().charAt(0);
  const cp = ch ? ch.codePointAt(0) : 0;
  return 'S' + cp.toString(16).toUpperCase().padStart(4, '0');
}
