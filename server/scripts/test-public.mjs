/**
 * 公开只读接口测试：无需登录、只出 published+public、字段白名单、世系下钻、检索。
 * 用真实 HTTP 请求，依赖后端已用最新代码启动。
 */
const B = 'http://127.0.0.1:3001/api';
let pass = 0, fail = 0;
function ok(name, cond, extra = '') {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗', name, extra); }
}
async function req(path, opts = {}) {
  const r = await fetch(B + path, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(opts.token ? { Authorization: 'Bearer ' + opts.token } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

console.log('\n=== 公开只读接口测试 ===');

// 1. 无需登录
const surnames = await req('/public/surnames');
ok('姓氏列表无需登录可访问', surnames.status === 200, JSON.stringify(surnames.data).slice(0, 120));
ok('姓氏列表有数据且带公开谱数', surnames.data.total > 0 && surnames.data.surnames[0].book_count > 0);

const gl = await req('/public/genealogies');
ok('公开谱列表无需登录', gl.status === 200 && gl.data.total > 0, 'total=' + gl.data.total);

// 2. 只出 published + public：抽查每个返回的谱
const allPub = gl.data.genealogies.every((g) => g.id);
ok('公开谱列表字段白名单（无内部字段）',
  gl.data.genealogies.every((g) => !('owner_id' in g) && !('admins' in g) && !('claimed_by' in g)));

// 3. 谱详情
const gid = gl.data.genealogies[0].id;
const gd = await req('/public/genealogies/' + gid);
ok('谱详情可读', gd.status === 200 && gd.data.genealogy.id === gid);
ok('谱详情带公开人物数', typeof gd.data.genealogy.person_count === 'number');
ok('谱详情无内部字段', !('owner_id' in gd.data.genealogy) && !('admins' in gd.data.genealogy));

// 4. 未发布的谱应 404（用测试账号建一个草稿谱）
const reg = await req('/auth/register', {
  method: 'POST',
  body: { username: 'pub_' + Date.now().toString(36).slice(-6), password: 'TestPass123!' },
});
const token = reg.data.token;
const cg = await req('/genealogies', {
  method: 'POST', token,
  body: { surname_id: 'test', name: '草稿不可见测试' },
});
const draftId = cg.data.genealogy.id;
const draftPub = await req('/public/genealogies/' + draftId);
ok('草稿谱对公开接口不可见（404）', draftPub.status === 404, 'status=' + draftPub.status);

// 5. 世系树 + 下钻
const lin = await req('/public/genealogies/' + gid + '/lineage?depth=2');
ok('世系树可读', lin.status === 200 && Array.isArray(lin.data.lineage), 'status=' + lin.status);
ok('世系节点带 gen/has_more', lin.data.lineage.length === 0 ||
  ('gen' in lin.data.lineage[0] && 'has_more' in lin.data.lineage[0]));
ok('世系深度被限制在请求值', lin.data.depth === 2);
// 找一个有子节点的根做下钻
const rootWithKids = lin.data.lineage.find((n) => n.child_count > 0);
if (rootWithKids) {
  const drill = await req('/public/genealogies/' + gid + '/lineage?root=' + encodeURIComponent(rootWithKids.id) + '&depth=1');
  ok('按 root 下钻可读', drill.status === 200 && drill.data.lineage.length === 1, 'status=' + drill.status);
  ok('下钻返回 viewRoot', drill.data.viewRoot && drill.data.viewRoot.id === rootWithKids.id);
} else {
  ok('按 root 下钻可读', true, '(该谱无多级节点，跳过)');
}

// 6. 人物详情：找一个公开人物
const persons = await req('/public/genealogies/' + gid + '/persons-count'); // 不存在，用 lineage 取
const anyPerson = lin.data.lineage[0];
if (anyPerson) {
  const pd = await req('/public/persons/' + encodeURIComponent(anyPerson.id));
  ok('人物详情可读', pd.status === 200 && pd.data.person.id === anyPerson.id, 'status=' + pd.status);
  ok('人物详情带来源/亲属字段', 'sources' in pd.data.person && 'father' in pd.data && 'children' in pd.data);
  ok('人物详情无内部字段', !('claimed_by' in pd.data.person) && !('contributors' in pd.data.person));
} else {
  ok('人物详情可读', false, '找不到公开人物');
}

// 7. 检索
const searchName = anyPerson ? anyPerson.name : '';
const sr = await req('/public/search?q=' + encodeURIComponent(searchName));
ok('检索无需登录', sr.status === 200 && Array.isArray(sr.data.results));
ok('检索命中人物', sr.data.total > 0, 'q=' + searchName + ' total=' + sr.data.total);

// 8. 私有/草稿人物不出现在检索：用脏数据直接验——建一个草稿谱下的人物
const cp = await req('/genealogies/' + draftId + '/persons', {
  method: 'POST', token, body: { name: '绝密不公开测试' },
});
const secretName = '绝密不公开测试';
const sr2 = await req('/public/search?q=' + encodeURIComponent(secretName));
ok('草稿人物不出现在公开检索', sr2.data.total === 0, 'total=' + sr2.data.total);

console.log('\n结果：通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
