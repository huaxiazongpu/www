/** 公开总谱 / 宗亲 / 谱牒网站。何氏排在姓氏类最前。 */
export const LINK_CATEGORIES = [
  { id: 'archive', name: '公藏谱籍', desc: '图书馆、国家平台上的家谱目录与影像' },
  { id: 'portal', name: '综合谱牒', desc: '跨姓氏查谱、修谱与姓氏资料' },
  { id: 'clan', name: '姓氏宗亲', desc: '各姓宗亲网、统谱网与宗亲会' },
  { id: 'local', name: '地方宗祠', desc: '地方支系、宗祠与怀宁一带公开站点' },
  { id: 'overseas', name: '海外宗亲', desc: '海外宗亲总会与恳亲组织' },
];

export const GENEALOGY_LINKS = [
  {
    category: 'archive',
    name: '上海图书馆家谱馆',
    url: 'https://www.library.sh.cn/special/GenealogyLibrary/',
    desc: '国内家谱专题馆，馆藏近四万种家谱，可到馆查阅。',
  },
  {
    category: 'archive',
    name: '中国家谱知识服务平台',
    url: 'https://jiapu.library.sh.cn/',
    desc: '上海图书馆主办，可按姓氏、堂号、谱籍地检索联合目录。',
  },
  {
    category: 'archive',
    name: '中华寻根网',
    url: 'http://ouroots.nlc.cn/',
    desc: '国家图书馆与澳门基金会合作，提供姓氏源流与家谱阅览。',
  },
  {
    category: 'archive',
    name: '中华古籍资源库',
    url: 'http://read.nlc.cn/thematDataSearch/toGujiIndex',
    desc: '国家图书馆古籍平台，含家谱等专题文献。',
  },
  {
    category: 'archive',
    name: '安徽家谱专题库',
    url: 'http://ahjp.ahlib.com:8011/',
    desc: '安徽省图书馆发布的安徽家谱影像，含怀宁一带谱籍线索。',
  },

  {
    category: 'portal',
    name: '族谱网',
    url: 'https://www.zupu.cn/',
    desc: '综合家谱平台，可按姓氏、地区查谱，并设各姓分站。',
  },
  {
    category: 'portal',
    name: '中国家谱网',
    url: 'https://www.jiapu.tv/',
    desc: '河南省家谱研究会主办，按姓氏、省份查询家谱。',
  },
  {
    category: 'portal',
    name: '中华百家姓',
    url: 'http://www.10000xing.cn/',
    desc: '姓氏源流、堂号与各姓资料汇总。',
  },

  { category: 'clan', surname: '何', name: '何氏宗族网', url: 'https://www.heshizu.com/', desc: '何氏宗亲、宗祠、族谱与各地族事。' },
  { category: 'clan', surname: '何', name: '何氏宗亲网', url: 'https://www.heshi8.cn/', desc: '何姓家谱、庐江何氏世系与寻根资料。' },
  { category: 'clan', surname: '何', name: '炎黄何氏网', url: 'https://he.zupu.cn/', desc: '族谱网何氏分站，何氏族谱与宗亲资讯。' },

  { category: 'clan', surname: '王', name: '中华王氏网', url: 'http://www.chinawang.org/', desc: '王氏源流、寻根与姓氏研究通讯。' },
  { category: 'clan', surname: '王', name: '炎黄王氏网', url: 'https://wang.zupu.cn/', desc: '王氏族谱、字辈与宗亲资讯。' },

  { category: 'clan', surname: '张', name: '张姓网', url: 'https://www.zhangxingshizu.com/pc/', desc: '濮阳张姓研究会站点，张姓祖根与宗亲动态。' },
  { category: 'clan', surname: '张', name: '华夏张氏统谱网', url: 'https://hxzstp.net/', desc: '华夏张氏统谱编修与各地支派资讯。' },
  { category: 'clan', surname: '张', name: '炎黄张氏网', url: 'https://zhang.zupu.cn/', desc: '张氏族谱与宗亲联谊资料。' },

  { category: 'clan', surname: '刘', name: '炎黄刘氏网', url: 'https://liu.zupu.cn/', desc: '刘氏族谱、彭城堂源流与寻根。' },
  { category: 'clan', surname: '陈', name: '陈氏恳亲联谊会', url: 'http://www.zhcsw.cn/', desc: '淮阳陈氏祖庭与各地陈氏恳亲动态。' },
  { category: 'clan', surname: '陈', name: '炎黄陈氏网', url: 'https://chen.zupu.cn/', desc: '陈氏族谱、源流与宗亲资讯。' },
  { category: 'clan', surname: '杨', name: '杨氏网', url: 'https://www.yangshijz.com/', desc: '杨氏字辈、宗祠与各地宗亲信息。' },
  { category: 'clan', surname: '杨', name: '炎黄杨氏网', url: 'https://yang.zupu.cn/', desc: '杨氏族谱与宗亲联谊。' },
  { category: 'clan', surname: '赵', name: '中国赵姓文化研究会', url: 'http://www.zhaoxingwenhua.com/', desc: '赵姓起源、迁徙与宗亲寻根。' },
  { category: 'clan', surname: '赵', name: '炎黄赵氏网', url: 'https://zhao.zupu.cn/', desc: '赵氏族谱与宗亲资讯。' },
  { category: 'clan', surname: '黄', name: '炎黄黄氏网', url: 'https://huang.zupu.cn/', desc: '黄氏族谱、江夏源流与寻根。' },
  { category: 'clan', surname: '周', name: '周氏信息网', url: 'http://www.zsxx.cn/', desc: '周氏宗族资讯、源流与寻亲。' },
  { category: 'clan', surname: '周', name: '炎黄周氏网', url: 'https://zhou.zupu.cn/', desc: '周氏族谱与宗亲联谊。' },
  { category: 'clan', surname: '李', name: '炎黄李氏网', url: 'https://li.zupu.cn/', desc: '李氏族谱、字辈与宗亲资讯。' },
  { category: 'clan', surname: '吴', name: '华夏吴氏网', url: 'http://worldwu.com/', desc: '吴氏宗亲、泰伯祭祀与各地吴会动态。' },
  { category: 'clan', surname: '吴', name: '炎黄吴氏网', url: 'https://wu.zupu.cn/', desc: '吴氏族谱与宗亲资讯。' },
  { category: 'clan', surname: '徐', name: '天下徐氏网', url: 'https://www.tianxiaxushi.com/', desc: '徐氏家谱、宗亲机构与祭祖动态。' },
  { category: 'clan', surname: '徐', name: '徐氏宗亲家园', url: 'https://www.xszqjy.com/', desc: '徐氏宗祠、春祭与宗亲联谊。' },
  { category: 'clan', surname: '徐', name: '炎黄徐氏网', url: 'https://xu.zupu.cn/', desc: '徐氏族谱与宗亲资讯。' },
  { category: 'clan', surname: '孙', name: '孙姓网', url: 'http://www.hxsun.com.cn/', desc: '孙氏宗亲、源流与各地家族汇总。' },
  { category: 'clan', surname: '孙', name: '炎黄孙氏网', url: 'https://sun.zupu.cn/', desc: '孙氏族谱与宗亲联谊。' },
  { category: 'clan', surname: '马', name: '中华马氏网', url: 'https://mashi.net.cn/', desc: '马氏宗谱研究、宗支源流与寻亲。' },
  { category: 'clan', surname: '马', name: '炎黄马氏网', url: 'https://ma.zupu.cn/', desc: '马氏族谱与宗亲资讯。' },
  { category: 'clan', surname: '洪', name: '炎黄洪氏网', url: 'https://hong.zupu.cn/', desc: '洪氏族谱、字辈与寻根。' },
  { category: 'clan', surname: '郎', name: '郎氏家族', url: 'http://www.langshijiazu.com/', desc: '郎氏宗祠、续谱与宗亲理事会资讯。' },
  { category: 'clan', surname: '郎', name: '炎黄郎氏网', url: 'https://lang.zupu.cn/', desc: '郎氏族谱与宗亲资讯。' },

  {
    category: 'local',
    surname: '刘',
    name: '独秀刘氏宗亲网',
    url: 'http://www.dxlszqw.com/',
    desc: '安徽怀宁独秀山刘氏宗祠与宗谱公开资料。',
  },

  {
    category: 'overseas',
    surname: '李',
    name: '世界李氏宗亲总会',
    url: 'https://www.whlf.org.tw/',
    desc: '全球李氏宗亲团体总会，会址台北。',
  },
  {
    category: 'overseas',
    surname: '刘',
    name: '全球刘氏宗亲会',
    url: 'https://www.liuclan.org/',
    desc: '海外刘氏宗亲联谊与各地分会信息。',
  },
];

const SURNAME_ORDER = ['何', '王', '张', '刘', '陈', '杨', '赵', '黄', '周', '李', '吴', '徐', '孙', '马', '洪', '郎'];

export function linksForSurname(name) {
  if (!name) return [];
  const key = String(name).replace(/氏$/, '');
  return GENEALOGY_LINKS.filter((item) => item.surname === key);
}

export function clanSurnameGroups(list = GENEALOGY_LINKS) {
  const map = new Map();
  for (const item of list.filter((x) => x.category === 'clan' || x.surname)) {
    if (!item.surname) continue;
    if (!map.has(item.surname)) map.set(item.surname, []);
    map.get(item.surname).push(item);
  }
  return [...map.entries()]
    .sort((a, b) => {
      const ia = SURNAME_ORDER.indexOf(a[0]);
      const ib = SURNAME_ORDER.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    })
    .map(([surname, items]) => ({ surname, items }));
}
