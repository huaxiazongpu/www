// 书脊短标签：与 demo 的 bookLabel 一致，封面只放「何氏」+ 支派短名，避免四字撑破 62px 封面。
export function bookLabel(g) {
  if (!g) return { name: '', sub: '' };
  const sName = g.surname_name || '';
  let sub = (g.branch || String(g.name || '').replace(sName, '')).replace(/[·\s]/g, '').slice(0, 5);
  if (sName && sub.indexOf(sName) === 0 && sub.length - sName.length >= 2) {
    sub = sub.slice(sName.length);
  }
  return {
    name: sName ? sName + '氏' : String(g.name || '').slice(0, 2),
    sub: sub || g.place || '',
  };
}
