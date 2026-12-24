import crypto from 'node:crypto';
import { Person, Counter } from '../models/index.js';

// 谱：g- 开头
export function newGenealogyId() {
  return 'g-' + Date.now().toString(36) + '-' + crypto.randomBytes(2).toString('hex');
}

// 账号：u- 开头（与谱上人物 p- 分属两套命名空间）
export function newUserId() {
  return 'u-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex');
}

export function newClaimId() {
  return 'c-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex');
}

export function newCommentId() {
  return 'cm-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex');
}

// 祠堂：h- 开头
export function newHallId() {
  return 'h-' + Date.now().toString(36) + '-' + crypto.randomBytes(2).toString('hex');
}

export function newMeritId() {
  return 'm-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex');
}

export function newMessageId() {
  return 'msg-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex');
}

// 独立人物：尚未挂谱时用 p-s- 开头
export function newStandalonePersonId() {
  return 'p-s-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex');
}

// 人物 ID 统一 p- 开头：把旧式 <谱id>-p0001 的 p 挪到最前 -> p-<谱id>-0001。
// 已是 p- 开头的原样返回。确定性映射，迁移与 seed 共用同一套规则。
export function toPersonId(oldId) {
  if (!oldId) return oldId;
  if (String(oldId).startsWith('p-')) return oldId;
  const m = String(oldId).match(/^(.+)-p(\d+)$/);
  if (!m) return 'p-' + oldId;
  return `p-${m[1]}-${m[2]}`;
}

// ===== 人物序号容量 =====
// 序号用 12 位 36 进制：36^12 ≈ 4.74×10^18（约 474 亿亿）条/谱，
// 是 100 亿的约 4.7 亿倍。考虑历代祖辈、很多代很多人登记，留足余量。
// 旧数据是 4 位十进制、上一版是 8 位 36 进制，位数不同，新旧不会撞号，无需迁移。
export const PERSON_SEQ_DIGITS = 12;
export const PERSON_SEQ_CAPACITY = 36 ** PERSON_SEQ_DIGITS;

// 生成人物 ID：p-<谱短码>-<12位36进制序号>
// 序号来自 counters 集合的原子自增，不用 countDocuments 全表扫描：
// 大谱录入不随规模变慢，并发录入不会撞号，删号后不复用旧号。
export async function newPersonId(genealogyId) {
  const base = String(genealogyId).replace(/^g-/, '');
  const key = 'person:' + genealogyId;
  for (let i = 0; i < 100; i++) {
    const c = await Counter.findOneAndUpdate(
      { _id: key },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    const serial = c.seq.toString(36).padStart(PERSON_SEQ_DIGITS, '0');
    const id = `p-${base}-${serial}`;
    if (!(await Person.exists({ id }))) return id;
  }
  throw new Error('无法生成唯一人物 ID');
}
