/* 华夏总谱 demo：世系树写死数据与交互（无外部依赖，file:// 直接可用） */
const treeData = [{
  id: "p0001", name: "何文渊", zi: "字静庵", years: "1752—1818", gen: 1,
  rank: "始迁祖", spouse: "配陈氏", childInfo: "子三人",
  children: [{
    id: "p0002", name: "何宗翰", zi: "字墨卿", years: "1778—1845", gen: 2,
    rank: "行一", spouse: "配张氏", childInfo: "子三人",
    children: [{
      id: "p0005", name: "何承祖", zi: "字绳武", years: "1801—1862", gen: 3,
      rank: "行一", spouse: "配王氏", childInfo: "子二人",
      children: [{
        id: "p0009", name: "何廷芳", zi: "字兰谷", years: "1826—1891", gen: 4,
        rank: "行一", spouse: "配刘氏", childInfo: "子二人",
        children: [{
          id: "p0017", name: "何绍庭", zi: "字慕周", years: "1852—1917", gen: 5,
          rank: "行一", spouse: "配周氏", childInfo: "子二人",
          children: [
            { id: "p0033", name: "何鸿钧", zi: "字衡甫", years: "1881—1943", gen: 6, rank: "行一", spouse: "配吴氏", childInfo: "", children: [] },
            { id: "p0034", name: "何鸿磐", zi: "字石甫", years: "1885—1952", gen: 6, rank: "行二", spouse: "配郑氏", childInfo: "", children: [] }
          ]
        }, {
          id: "p0018", name: "何绍棠", zi: "字憩棠", years: "1856—1920", gen: 5,
          rank: "行二", spouse: "配徐氏", childInfo: "子一人",
          children: [
            { id: "p0035", name: "何鸿藻", zi: "字子青", years: "1888—1960", gen: 6, rank: "行一", spouse: "配孙氏", childInfo: "", children: [] }
          ]
        }]
      }, {
        id: "p0010", name: "何廷玉", zi: "字润甫", years: "1830—1888", gen: 4,
        rank: "行二", spouse: "配孙氏", childInfo: "子一人",
        children: [{
          id: "p0019", name: "何绍椿", zi: "字寿岩", years: "1860—1925", gen: 5,
          rank: "行一", spouse: "配何氏", childInfo: "子二人",
          children: [
            { id: "p0036", name: "何鸿逵", zi: "字云程", years: "1890—1958", gen: 6, rank: "行一", spouse: "配叶氏", childInfo: "", children: [] },
            { id: "p0037", name: "何鸿逑", zi: "字云洲", years: "1894—1966", gen: 6, rank: "行二", spouse: "配许氏", childInfo: "", children: [] }
          ]
        }]
      }]
    }, {
      id: "p0006", name: "何承业", zi: "字立斋", years: "1805—1870", gen: 3,
      rank: "行二", spouse: "配赵氏", childInfo: "子一人",
      children: [{
        id: "p0011", name: "何廷瑞", zi: "字云亭", years: "1835—1902", gen: 4,
        rank: "行一", spouse: "配冯氏", childInfo: "子一人",
        children: [{
          id: "p0020", name: "何绍康", zi: "字济之", years: "1865—1931", gen: 5,
          rank: "行一", spouse: "配沈氏", childInfo: "子一人",
          children: [
            { id: "p0038", name: "何鸿铭", zi: "字新之", years: "1896—1972", gen: 6, rank: "行一", spouse: "配邵氏", childInfo: "", children: [] }
          ]
        }]
      }]
    }, {
      id: "p0007", name: "何承先", zi: "字启后", years: "1808—1876", gen: 3,
      rank: "行三", spouse: "配钱氏", childInfo: "子二人",
      children: [{
        id: "p0012", name: "何廷桂", zi: "字秋岩", years: "1840—1908", gen: 4,
        rank: "行一", spouse: "配孔氏", childInfo: "子一人",
        children: [{
          id: "p0021", name: "何绍铭", zi: "字警盘", years: "1872—1938", gen: 5,
          rank: "行一", spouse: "配潘氏", childInfo: "子二人",
          children: [
            { id: "p0039", name: "何鸿业", zi: "字幼樵", years: "1901—1975", gen: 6, rank: "行一", spouse: "配顾氏", childInfo: "", children: [] },
            { id: "p0040", name: "何鸿文", zi: "字幼文", years: "1905—1981", gen: 6, rank: "行二", spouse: "配陆氏", childInfo: "", children: [] }
          ]
        }]
      }, {
        id: "p0013", name: "何廷楹", zi: "字翼亭", years: "1845—1911", gen: 4,
        rank: "行二", spouse: "配颜氏", childInfo: "子一人",
        children: [{
          id: "p0022", name: "何绍彭", zi: "字寿臣", years: "1878—1944", gen: 5,
          rank: "行一", spouse: "配金氏", childInfo: "", children: []
        }]
      }]
    }]
  }, {
    id: "p0003", name: "何宗白", zi: "字素臣", years: "1783—1852", gen: 2,
    rank: "行二", spouse: "配黄氏", childInfo: "子一人",
    children: [{
      id: "p0008", name: "何承志", zi: "字继之", years: "1812—1879", gen: 3,
      rank: "行一", spouse: "配何氏", childInfo: "子二人",
      children: [{
        id: "p0014", name: "何廷槐", zi: "字荫三", years: "1843—1912", gen: 4,
        rank: "行一", spouse: "配杜氏", childInfo: "子一人",
        children: [{
          id: "p0023", name: "何绍庚", zi: "字星垣", years: "1874—1940", gen: 5,
          rank: "行一", spouse: "配戴氏", childInfo: "子一人",
          children: [
            { id: "p0041", name: "何鸿猷", zi: "字嘉谋", years: "1903—1985", gen: 6, rank: "行一", spouse: "配严氏", childInfo: "", children: [] }
          ]
        }]
      }, {
        id: "p0015", name: "何廷樟", zi: "字豫章", years: "1848—1920", gen: 4,
        rank: "行二", spouse: "配魏氏", childInfo: "子一人",
        children: [{
          id: "p0024", name: "何绍箕", zi: "字星舟", years: "1880—1951", gen: 5,
          rank: "行一", spouse: "配苏氏", childInfo: "", children: []
        }]
      }]
    }]
  }, {
    id: "p0004", name: "何宗岳", zi: "字峻臣", years: "1788—1861", gen: 2,
    rank: "行三", spouse: "配林氏", childInfo: "子一人",
    children: [{
      id: "p0016", name: "何承乾", zi: "字健行", years: "1818—1884", gen: 3,
      rank: "行一", spouse: "配段氏", childInfo: "子一人",
      children: [{
        id: "p0025", name: "何廷栋", zi: "字梁材", years: "1850—1918", gen: 4,
        rank: "行一", spouse: "配汤氏", childInfo: "子一人",
        children: [{
          id: "p0026", name: "何绍庭", zi: "字荫庭", years: "1882—1949", gen: 5,
          rank: "行一", spouse: "配尹氏", childInfo: "", children: []
        }]
      }]
    }]
  }]
}];

function renderNode(person, maxDepth, currentDepth) {
  maxDepth = maxDepth || 99;
  currentDepth = currentDepth || 1;
  const li = document.createElement('li');
  li.dataset.gen = person.gen;
  li.dataset.id = person.id;

  const node = document.createElement('div');
  node.className = 'node';

  const actualChildren = person.children && person.children.length > 0;
  const hasChildren = actualChildren && currentDepth < maxDepth;
  const toggle = document.createElement('button');
  toggle.className = 'node-toggle' + (hasChildren ? '' : ' leaf');
  toggle.textContent = hasChildren ? '−' : '·';
  toggle.setAttribute('aria-label', hasChildren ? '折叠或展开分支' : '无下级');
  if (hasChildren) {
    toggle.addEventListener('click', function () {
      const collapsed = li.classList.toggle('collapsed');
      toggle.textContent = collapsed ? '+' : '−';
      toggle.setAttribute('aria-expanded', String(!collapsed));
    });
  } else {
    toggle.disabled = true;
  }

  const body = document.createElement('div');
  body.className = 'node-body';
  const line1 = document.createElement('div');
  line1.className = 'node-line1';
  line1.innerHTML =
    '<span class="node-gen">' + person.gen + '世</span>' +
    '<a class="node-name" href="person.html?id=' + person.id + '">' + person.name + '</a>' +
    '<span class="node-zi">' + person.zi + '</span>' +
    '<span class="node-years">' + person.years + '</span>';
  const line2 = document.createElement('div');
  line2.className = 'node-line2';
  const bits = [person.rank, person.spouse, person.childInfo].filter(Boolean);
  line2.innerHTML = bits.map(function (b) { return '<span>' + b + '</span>'; }).join('');
  if (actualChildren && !hasChildren) {
    const more = document.createElement('a');
    more.className = 'tree-more';
    more.href = 'tree.html?root=' + person.id + '&depth=3';
    more.textContent = '展开此支 ›';
    line2.appendChild(more);
  }
  body.appendChild(line1);
  body.appendChild(line2);
  node.appendChild(toggle);
  node.appendChild(body);
  li.appendChild(node);

  if (hasChildren) {
    const ul = document.createElement('ul');
    person.children.forEach(function (child) { ul.appendChild(renderNode(child, maxDepth, currentDepth + 1)); });
    li.appendChild(ul);
  }
  return li;
}

function findPerson(id) {
  let found = null;
  function walk(p) {
    if (p.id === id) found = p;
    (p.children || []).forEach(walk);
  }
  treeData.forEach(walk);
  return found;
}

function mountTree() {
  const root = document.getElementById('treeRoot');
  if (!root) return;
  const params = new URLSearchParams(location.search);
  const rootId = params.get('root');
  const depth = Math.max(1, Math.min(6, Number(params.get('depth')) || 3));
  const branch = rootId ? findPerson(rootId) : null;
  const list = branch ? [branch] : treeData;
  const limit = branch ? depth : 99;
  const ul = document.createElement('ul');
  list.forEach(function (p) { ul.appendChild(renderNode(p, limit, 1)); });
  root.appendChild(ul);

  const hint = document.getElementById('branchHint');
  if (hint) {
    hint.textContent = branch
      ? '当前视图：以 ' + branch.name + ' 为根，显示 ' + depth + ' 代 · 点「展开此支」继续下钻'
      : '全谱视图：共 35 人、六世 · 点节点上的「展开此支」可切到分支视图';
  }
  const filter = document.getElementById('rootFilter');
  if (filter && branch) filter.value = branch.id;
}

function expandAll(collapsed) {
  document.querySelectorAll('#treeRoot li').forEach(function (li) {
    li.classList.toggle('collapsed', collapsed);
    const btn = li.querySelector(':scope > .node > .node-toggle');
    if (btn && !btn.classList.contains('leaf')) {
      btn.textContent = collapsed ? '+' : '−';
      btn.setAttribute('aria-expanded', String(!collapsed));
    }
  });
}

function bindTreeToolbar() {
  const rootFilter = document.getElementById('rootFilter');
  if (rootFilter) {
    rootFilter.addEventListener('change', function () {
      location.href = this.value === 'all' ? 'tree.html' : 'tree.html?root=' + this.value + '&depth=3';
    });
  }

  const genFilter = document.getElementById('genFilter');
  if (genFilter) {
    genFilter.addEventListener('change', function () {
      const max = genFilter.value === 'all' ? 99 : Number(genFilter.value);
      document.querySelectorAll('#treeRoot li').forEach(function (li) {
        li.classList.toggle('dim', Number(li.dataset.gen) > max);
      });
    });
  }

  const search = document.getElementById('treeSearch');
  if (search) {
    search.addEventListener('input', function () {
      const kw = search.value.trim();
      document.querySelectorAll('#treeRoot .node').forEach(function (n) { n.classList.remove('hit'); });
      if (!kw) return;
      document.querySelectorAll('#treeRoot .node-name').forEach(function (a) {
        if (a.textContent.indexOf(kw) !== -1) {
          const node = a.closest('.node');
          node.classList.add('hit');
          let parent = node.parentElement;
          while (parent && parent !== document.getElementById('treeRoot')) {
            if (parent.tagName === 'LI' && parent.classList.contains('collapsed')) {
              parent.classList.remove('collapsed');
              const btn = parent.querySelector(':scope > .node > .node-toggle');
              if (btn) { btn.textContent = '−'; btn.setAttribute('aria-expanded', 'true'); }
            }
            parent = parent.parentElement;
          }
        }
      });
    });
  }

  const expandBtn = document.getElementById('expandAll');
  const collapseBtn = document.getElementById('collapseAll');
  if (expandBtn) expandBtn.addEventListener('click', function () { expandAll(false); });
  if (collapseBtn) collapseBtn.addEventListener('click', function () { expandAll(true); });
}

document.addEventListener('DOMContentLoaded', function () {
  mountTree();
  bindTreeToolbar();
});
