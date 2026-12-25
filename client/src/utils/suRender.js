/**
 * 苏式垂珠图渲染（纯函数版，移植自 demo/su.html，数据源换成公开接口 lineage）。
 * 输入：lineage 树节点数组（每节点 {id,name,alias,rank,spouse,years,children,...}）。
 * 输出：可 v-html 的 SVG 字符串 + 页脚说明。
 */
const cn = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const RIGHT_PAD = 68, LEFT_PAD = 80, SLOT_W = 108, ROW = 190, TOP = 132, NAME = 19;
const PAGE_SPAN = 5, MIN_SHEET_W = 1180;

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// 按 Unicode 字符拆开，避免把扩展区汉字拆成两个乱码
function charsOf(text) {
  return Array.from(String(text == null ? '' : text));
}

// 把树的 root 扁平化成 nodes 数组：{ n, d, parent, _slot }
function flatten(root, maxDepth) {
  const nodes = [];
  (function walk(n, parent, d) {
    const it = { n, d, parent, _slot: 0 };
    nodes.push(it);
    if (d < maxDepth - 1 && n.children && n.children.length) {
      n.children.forEach((c) => walk(c, it, d + 1));
    }
  })(root, null, 0);
  return nodes;
}

function nameHeight(n) { return charsOf(n.name).length * (NAME + 4) + 6; }

function vtext(x, y, text, size, cls, href, spacing, anchor) {
  const step = size + (spacing || 0);
  const ta = anchor ? ' text-anchor="' + anchor + '"' : '';
  const inner = charsOf(text).map((ch, i) =>
    '<tspan x="' + x + '" y="' + (y + i * step) + '"' + ta + '>' + esc(ch) + '</tspan>'
  ).join('');
  const body = '<text class="' + cls + '">' + inner + '</text>';
  return href ? '<a href="' + href + '">' + body + '</a>' : body;
}

function htext(x, y, text, cls, anchor, size) {
  return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" class="' + cls + '"' +
    (size ? ' style="font-size:' + size + 'px"' : '') + '>' + esc(text) + '</text>';
}

// 计算某页区间 [s,e] 自右向左排布需要占用的槽位数
function slotCount(nodes, s, e) {
  const pageNodes = nodes.filter((it) => it.d >= s && it.d <= e);
  const kidsOf = (it) => pageNodes.filter((x) => x.parent === it && x.d === it.d + 1);
  let pos = 0;
  function assign(it) {
    const kids = kidsOf(it);
    if (it.d === e || !kids.length) { pos++; }
    else kids.forEach(assign);
  }
  nodes.filter((it) => it.d === s).forEach(assign);
  return pos;
}

function renderPage(pg, index, count, nodes, rootGen, sheetW, title, personHref) {
  const pageNodes = nodes.filter((it) => it.d >= pg.s && it.d <= pg.e);
  const levels = pg.e - pg.s + 1;
  const sheetH = TOP + levels * ROW + 58;
  const kidsOf = (it) => pageNodes.filter((x) => x.parent === it && x.d === it.d + 1);

  // 右起槽位：长房在最右，父与长子同位
  let pos = 0;
  function assign(it) {
    const kids = kidsOf(it);
    if (it.d === pg.e || !kids.length) it._slot = pos++;
    else { kids.forEach(assign); it._slot = Math.min.apply(null, kids.map((k) => k._slot)); }
  }
  nodes.filter((it) => it.d === pg.s).forEach(assign);
  const xOf = (it) => sheetW - RIGHT_PAD - (it._slot + 0.5) * SLOT_W;
  const yOf = (it) => TOP + (it.d - pg.s) * ROW;

  const genFrom = cn[rootGen + pg.s] || rootGen + pg.s;
  const genTo = cn[rootGen + pg.e] || rootGen + pg.e;
  const out = ['<svg class="su-page-svg" viewBox="0 0 ' + sheetW + ' ' + sheetH + '" width="' + sheetW + '" height="' + sheetH +
    '" role="img" aria-label="苏式垂珠世系图 第' + index + '页">'];

  // 纸面与双线版框
  out.push('<rect x="0" y="0" width="' + sheetW + '" height="' + sheetH + '" fill="#fdf9ee"/>');
  out.push('<rect x="9" y="9" width="' + (sheetW - 18) + '" height="' + (sheetH - 18) + '" fill="none" stroke="#6b6050" stroke-width="2"/>');
  out.push('<rect x="15" y="15" width="' + (sheetW - 30) + '" height="' + (sheetH - 30) + '" fill="none" stroke="#6b6050" stroke-width="0.8"/>');
  out.push(htext(sheetW / 2, 38, title + '　第' + index + '页', 'su-head', 'middle', 13));
  out.push('<path d="M34 48 H' + (sheetW - 34) + '" stroke="#d9cdb6" stroke-width="0.8"/>');

  // 世代横格
  for (let g = 0; g < levels; g++) {
    const gy = TOP + g * ROW - 26;
    out.push('<path class="su-rule" d="M34 ' + gy + ' H' + (sheetW - 34) + '"/>');
  }

  // 父子线：淡红虚线横杠承接
  pageNodes.forEach((it) => {
    const kids = kidsOf(it);
    if (!kids.length || it.d >= pg.e) return;
    const x0 = xOf(it), y0 = yOf(it) + nameHeight(it.n) + 24;
    const bus = y0 + Math.max(20, (ROW - nameHeight(it.n) - 52) / 2);
    const xs = kids.map(xOf);
    const lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
    out.push('<path class="su-line" d="M' + x0 + ' ' + y0 + ' V' + bus + '"/>');
    if (kids.length > 1) out.push('<path class="su-line su-bus" d="M' + lo + ' ' + bus + ' H' + hi + '"/>');
    kids.forEach((k) => {
      out.push('<path class="su-line" d="M' + xOf(k) + ' ' + bus + ' V' + (yOf(k) - 14) + '"/>');
    });
  });

  // 世次牌（右侧黑底白字）
  for (let g2 = 0; g2 < levels; g2++) {
    const label = (cn[rootGen + pg.s + g2] || rootGen + pg.s + g2) + '世';
    const ly = TOP + g2 * ROW + 14;
    out.push('<rect class="su-gen-box" x="' + (sheetW - 64) + '" y="' + ly + '" width="32" height="96" rx="7"/>');
    out.push(vtext(sheetW - 48, ly + 47, label, 16, 'su-gen-label', null, 0, 'middle'));
  }

  // 名字节点
  pageNodes.forEach((it) => {
    const n = it.n, x = xOf(it), y = yOf(it);
    const nh = nameHeight(n);
    if (it.d === pg.s && pg.s > 0) out.push(htext(x, y - 16, '承前页', 'su-carry', 'middle', 10));
    const href = personHref ? personHref(n.id) : null;
    out.push(vtext(x, y + 2, n.name || '', NAME, 'su-name', href, 4));
    // 字/号、行第
    const zi = [(n.alias || [])[0] || '', n.rank && n.rank !== '行一' ? n.rank : ''].filter(Boolean).join('');
    if (zi) out.push(vtext(x - 22, y + 4, zi, 12, 'su-bio1', null, 2));
    // 生卒
    if (n.years) out.push(htext(x, y + nh + 10, n.years, 'su-years', 'middle', 10));
    // 配氏
    if (n.spouse) out.push(vtext(x - 50, y + 6, charsOf(n.spouse).slice(0, 12).join(''), 9.5, 'su-bio3', null, 1.5));
  });

  out.push('<path d="M34 ' + (sheetH - 48) + ' H' + (sheetW - 34) + '" stroke="#d9cdb6" stroke-width="0.8"/>');
  out.push(htext(sheetW / 2, sheetH - 30, genFrom + '世至' + genTo + '世　本页 ' + pageNodes.length + ' 人', 'su-pagefoot', 'middle', 11));
  out.push('</svg>');
  return '<div class="su-page">' + out.join('') + '</div>';
}

/**
 * 主渲染函数。
 * @param {Object} opts
 * @param {Array} opts.lineage 世系树（roots）
 * @param {String} opts.rootId 起祖 id（空则取第一个 root）
 * @param {Number} opts.maxDepth 显示至几世（默认 6）
 * @param {String} opts.title 页眉标题
 * @param {Function} opts.personHref (personId) => url
 * @returns {Object} { html, footer, pages, rootName, rootGen }
 */
export function renderSu(opts) {
  const { lineage = [], rootId = '', maxDepth = 6, title = '', personHref } = opts;
  if (!lineage.length) return { html: '<p class="su-empty">无世系数据</p>', footer: '', pages: 0, rootName: '', rootGen: 1 };

  // 找起祖
  let root = null;
  let rootGen = 1;
  (function walk(list, d) {
    list.forEach((n) => {
      if (n.id === rootId) { root = n; rootGen = d; }
      if (n.children) walk(n.children, d + 1);
    });
  })(lineage, 1);
  if (!root) { root = lineage[0]; rootGen = 1; }

  const nodes = flatten(root, maxDepth);
  let maxD = 0;
  nodes.forEach((it) => { if (it.d > maxD) maxD = it.d; });

  // 动态分页：每页优先五世，其次四世；只剩更少世代时按剩余排。重叠一世承接。
  const pages = [];
  let s = 0;
  while (s <= maxD) {
    const remain = maxD - s + 1;
    const span = remain >= PAGE_SPAN ? PAGE_SPAN : remain;
    const chosen = s + span - 1;
    pages.push({ s, e: chosen });
    if (chosen >= maxD) break;
    s = chosen;
  }
  // 末页若只剩两三维，往回补到四世，避免又回到两层父子
  if (pages.length > 1 && maxD >= 3) {
    const last = pages[pages.length - 1];
    if (last.e - last.s + 1 < 4) last.s = Math.max(0, last.e - 3);
  }

  // 统一页宽：槽位加宽，页宽不够时铺到最小谱页宽度
  let maxSlots = 1;
  pages.forEach((pg) => { const c = slotCount(nodes, pg.s, pg.e); if (c > maxSlots) maxSlots = c; });
  const sheetW = Math.max(MIN_SHEET_W, maxSlots * SLOT_W + RIGHT_PAD + LEFT_PAD);

  const html = pages.map((pg, i) => renderPage(pg, i + 1, pages.length, nodes, rootGen, sheetW, title, personHref))
    .join('<div class="su-page-gap"><span>承接下页</span></div>');
  const footer = '起祖：' + (root.name || '') + '（' + (cn[rootGen] || rootGen) + '世）　共 ' + pages.length + ' 页　全谱 ' + nodes.length + ' 人';
  return { html, footer, pages: pages.length, rootName: root.name || '', rootGen };
}

// 供起祖下拉用：列出前几代可作起祖的节点
export function suRootOptions(lineage) {
  const out = [];
  (function collect(list, depth) {
    list.forEach((n) => {
      out.push({ id: n.id, label: (cn[depth] || depth) + '世　' + n.name });
      if (depth < 2 && n.children && n.children.length) collect(n.children, depth + 1);
    });
  })(lineage, 1);
  return out;
}
