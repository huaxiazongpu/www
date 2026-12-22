import mongoose from 'mongoose';

const { Schema } = mongoose;

// 通用原子计数器。
// 人物序号用 $inc 原子取号，而不是 countDocuments 全表数一遍：
//   - 常数开销，大谱（几十万、上百万人物）也不会越来越慢
//   - 原子自增，多人同时录入不会撞号
//   - 单调不回退，删除人物后不会复用旧号
// _id 约定：person:<genealogyId>
const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { collection: 'counters', versionKey: false }
);

export const Counter = mongoose.model('Counter', counterSchema);
