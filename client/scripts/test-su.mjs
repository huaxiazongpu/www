/**
 * 苏式渲染函数验证：用真实公开接口 lineage 数据跑 renderSu，检查关键 SVG 结构。
 * 前端非模块依赖（suRender.js 是纯 ESM，无 Vue 依赖），可直接 import。
 */
import { renderSu, suRootOptions } from '../src/utils/suRender.js';

const B = 'http://127.0.0.1:3001/api';
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, x); } };

const gid = 'he-2024';
const g = await (await fetch(B + '/public/genealogies/' + gid)).json();
const lin = await (await fetch(B + '/public/genealogies/' + gid + '/lineage?depth=8')).json();
console.log('谱:', g.genealogy.name, '| lineage 根数:', lin.lineage.length, '| 总人数:', lin.total);

const r = renderSu({
  lineage: lin.lineage,
  rootId: '',
  maxDepth: 8,
  title: g.genealogy.name,
  personHref: (id) => '/view/person/' + encodeURIComponent(id),
});

ok('渲染出 SVG 页面', r.html.includes('<svg') && r.html.includes('su-page-svg'));
ok('有双线版框', (r.html.match(/stroke="#6b6050"/g) || []).length >= 2);
ok('有世代横格(su-rule 类，虚线样式在 CSS)', (r.html.match(/class="su-rule"/g) || []).length > 0);
ok('有世次牌', r.html.includes('su-gen-box') && r.html.includes('su-gen-label'));
ok('世次牌文字居中(text-anchor)', r.html.includes('su-gen-label') && r.html.includes('text-anchor="middle"'));
ok('名字逐字竖排(tspan)', (r.html.match(/<tspan/g) || []).length > 10);
ok('名字是大字(su-name)', r.html.includes('class="su-name"'));
ok('点名字有链接', r.html.includes('/view/person/'));
ok('父子连线存在', r.html.includes('su-line'));
ok('有页脚(第N页+人数)', r.html.includes('su-pagefoot') && r.html.includes('本页'));
ok('有页脚说明', /共 \d+ 页/.test(r.footer), r.footer);
ok('分页数量合理', r.pages >= 1 && r.pages <= 10, 'pages=' + r.pages);
ok('宽度未溢出(有viewBox)', /viewBox="0 0 \d+ \d+"/.test(r.html));

const pageSvgs = r.html.split('<div class="su-page">').slice(1);
const pageSpans = pageSvgs.map((svg) => (svg.match(/class="su-gen-label"/g) || []).length);
ok('每页四五世', pageSpans.every((n) => n >= 4 && n <= 5), 'spans=' + pageSpans.join(','));
ok('存在四五世同页', pageSpans.some((n) => n >= 4 && n <= 5), 'spans=' + pageSpans.join(','));
ok('谱页宽度足够', /viewBox="0 0 (1[2-9]\d\d|[2-9]\d\d\d) /.test(r.html), r.html.match(/viewBox="0 0 \d+ \d+"/)?.[0]);

const opts = suRootOptions(lin.lineage);
ok('起祖下拉有选项', opts.length > 0, 'opts=' + opts.length);

console.log('\n结果：通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
