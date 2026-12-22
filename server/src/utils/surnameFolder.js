const COMPOUND = new Set([
  '欧阳', '司马', '上官', '诸葛', '司徒', '东方', '皇甫', '尉迟',
  '公孙', '慕容', '长孙', '宇文', '司空', '端木', '独孤', '南宫',
  '夏侯', '闻人', '赫连', '澹台', '公冶', '宗政', '濮阳', '淳于',
  '单于', '太叔', '申屠', '仲孙', '轩辕', '令狐', '钟离', '鲜于',
]);

// 从姓名、祠堂名或直接填写的姓里取出文件夹名。何廷芳 / 怀宁何氏宗祠 → 何
export function surnameFolder(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  const shi = raw.match(/([\u4e00-\u9fa5]{1,2})氏/);
  if (shi) return shi[1];
  const han = raw.replace(/[^\u4e00-\u9fa5]/g, '');
  if (!han) return '';
  if (han.length >= 2 && COMPOUND.has(han.slice(0, 2))) return han.slice(0, 2);
  return han[0];
}
