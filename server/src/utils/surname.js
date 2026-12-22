import { Surname, surnameCode } from '../models/Surname.js';

// 把用户填写的姓氏（汉字、已有 id 或拼音）解析成库里的 Surname。
// 没有这条姓就按汉字新建，保证新建谱书能出现在公开姓氏导航里。
export async function resolveSurname(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;

  const byId = await Surname.findOne({ id: raw });
  if (byId) return byId;

  const byName = await Surname.findOne({ name: raw });
  if (byName) return byName;

  const bySlug = await Surname.findOne({ slug: raw.toLowerCase() });
  if (bySlug) return bySlug;

  const han = raw.replace(/[^\u4e00-\u9fa5]/g, '');
  if (!han) return null;

  const id = surnameCode(han);
  const existing = await Surname.findOne({ $or: [{ id }, { name: han }] });
  if (existing) return existing;

  return Surname.create({
    id,
    name: han,
    slug: han,
    hall: '',
    book_count: 0,
  });
}
