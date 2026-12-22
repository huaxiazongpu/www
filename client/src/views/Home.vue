<template>
  <div>
    <div class="demo-note">演示数据：当前谱书、人物与世系均为演示内容。正式网站即将发布。</div>
    <section class="hero">
      <h1>华夏总谱</h1>
      <p>按姓氏汇集民间宗谱，把纸上的世系整理成可以一层层往下看、能查到出处的公开资料。这里展示的是已经整理发布的部分。</p>
      <form class="hero-search" @submit.prevent="goSearch">
        <input v-model="q" type="text" placeholder="输入姓名、字、号或籍贯，例如：何廷芳" />
        <button class="btn" type="submit">查谱</button>
      </form>
      <div class="hero-actions">
        <router-link v-if="!store.user" to="/register" class="btn">注册修谱</router-link>
        <router-link v-if="!store.user" to="/login" class="btn btn-ghost">登录工作台</router-link>
        <router-link v-else to="/start" class="btn">进入工作台</router-link>
      </div>
    </section>

    <section class="stats">
      <div class="card stat"><b>{{ stats.surnames }}</b><span>已收录姓氏</span></div>
      <div class="card stat"><b>{{ stats.genealogies }}</b><span>已发布谱书</span></div>
      <div class="card stat"><b>{{ peopleCount }}</b><span>谱中人物</span></div>
      <div class="card stat"><b>{{ stats.updated }}</b><span>最近更新</span></div>
    </section>

    <router-link :to="hallUrl" class="hall-entry">
      <span class="hall-entry-seal">祠</span>
      <div>
        <h3>{{ hallTitle }}</h3>
        <p>{{ hallSub }}</p>
      </div>
      <span class="hall-entry-go">进入祠堂 →</span>
    </router-link>

    <router-link to="/links" class="hall-entry links-entry">
      <span class="hall-entry-seal">链</span>
      <div>
        <h3>族谱网站</h3>
        <p>何氏宗族网等宗亲站、图书馆谱籍库，按门类收录</p>
      </div>
      <span class="hall-entry-go">查看链接 →</span>
    </router-link>

    <section class="card pad" style="margin-bottom: 24px">
      <h2 class="section-title">按姓氏浏览</h2>
      <div class="surname-grid">
        <router-link v-for="s in surnames" :key="s.id" :to="'/view/surname/' + s.id" class="card surname-card">
          <span class="big">{{ s.name }}</span>
          <small>{{ s.book_count }} 部谱</small>
        </router-link>
        <p v-if="!surnames.length && !loading" class="muted">暂无公开谱书</p>
      </div>
    </section>

    <section class="card pad layout-section">
      <h2 class="section-title">世系版式：挑一种看</h2>
      <div class="layout-grid">
        <router-link :to="suUrl" class="layout-card">
          <div class="layout-thumb">
            <svg width="150" height="84" viewBox="0 0 150 84" aria-hidden="true">
              <rect x="3" y="3" width="144" height="78" fill="#fdf9ee" stroke="#6b6050" stroke-width="1.2"/>
              <rect x="7" y="7" width="136" height="70" fill="none" stroke="#6b6050" stroke-width="0.5"/>
              <g stroke="#e8c9c9" stroke-width="0.8" stroke-dasharray="3 2"><path d="M13 31H120M13 63H120"/></g>
              <g fill="none" stroke="#b04a3a" stroke-width="0.9"><path d="M111 27V37M43 37H111M89 37V43M66 37V43M43 37V43"/></g>
              <g fill="#3b2e1a"><rect x="109" y="12" width="5" height="6"/><rect x="109" y="19" width="5" height="6"/><rect x="87" y="44" width="5" height="6"/><rect x="87" y="51" width="5" height="6"/><rect x="64" y="44" width="5" height="6"/><rect x="64" y="51" width="5" height="6"/><rect x="41" y="44" width="5" height="6"/><rect x="41" y="51" width="5" height="6"/></g>
              <g fill="#8b6b3f"><rect x="103" y="13" width="2" height="11"/><rect x="81" y="45" width="2" height="11"/><rect x="58" y="45" width="2" height="11"/><rect x="35" y="45" width="2" height="11"/></g>
              <g fill="#26231f"><rect x="124" y="11" width="13" height="28" rx="2"/><rect x="124" y="43" width="13" height="28" rx="2"/></g>
              <g fill="#fffdf7" font-size="7" font-family="serif" text-anchor="middle"><text x="130.5" y="22">一</text><text x="130.5" y="30">世</text><text x="130.5" y="54">二</text><text x="130.5" y="62">世</text></g>
            </svg>
          </div>
          <h3>苏式垂珠图</h3>
          <p>照老谱单页排印：双线版框、竖排人名、淡红垂珠线和右侧世次牌，名旁小字记事，放不下自动加页。</p>
          <span class="layout-tag">老式 · 垂珠体</span>
        </router-link>
        <router-link :to="treeUrl" class="layout-card">
          <div class="layout-thumb">
            <svg width="150" height="84" viewBox="0 0 150 84" aria-hidden="true">
              <g fill="none" stroke="#b9ad98" stroke-width="1"><path d="M18 21V50M18 34H30M18 50H30M36 41V70M36 70H48"/></g>
              <g fill="#fff" stroke="#c9bda6" stroke-width="0.9"><rect x="8" y="8" width="68" height="13" rx="2"/><rect x="30" y="28" width="64" height="13" rx="2"/><rect x="30" y="44" width="64" height="13" rx="2"/><rect x="48" y="64" width="62" height="13" rx="2"/></g>
              <g fill="#9c3b2c"><rect x="11" y="11" width="11" height="7" rx="1"/><rect x="33" y="31" width="11" height="7" rx="1"/><rect x="33" y="47" width="11" height="7" rx="1"/><rect x="51" y="67" width="11" height="7" rx="1"/></g>
              <g fill="#3b2e1a"><rect x="26" y="13" width="22" height="2.5"/><rect x="48" y="33" width="22" height="2.5"/><rect x="48" y="49" width="22" height="2.5"/><rect x="66" y="69" width="22" height="2.5"/></g>
              <g fill="#b8aa92"><rect x="26" y="17" width="34" height="1.5"/><rect x="48" y="37" width="34" height="1.5"/><rect x="48" y="53" width="34" height="1.5"/><rect x="66" y="73" width="34" height="1.5"/></g>
            </svg>
          </div>
          <h3>横排世系树</h3>
          <p>父子直线下垂，点击展开折叠，适合在屏幕上逐层翻看。</p>
          <span class="layout-tag">原有版式</span>
        </router-link>
      </div>
    </section>

    <section class="card pad" style="margin-bottom: 24px">
      <h2 class="section-title">最近发布</h2>
      <router-link v-for="g in genealogies.slice(0, 3)" :key="g.id" :to="'/view/genealogy/' + g.id" class="book-item">
        <div class="book-cover"><span class="bc-name">{{ bookLabel(g).name }}</span><span class="bc-sub">{{ bookLabel(g).sub }}</span></div>
        <div class="book-main">
          <h3>{{ g.name }}</h3>
          <p>{{ g.era || '' }}{{ g.era && g.place ? ' · ' : '' }}{{ g.place || '未填地域' }} · 含卷次目录与来源标注。</p>
          <div class="book-meta"><span>{{ (g.surname_name || '') + (g.surname_name ? '氏' : (g.branch || '未分房支')) }}</span><span>{{ g.version || ('第 ' + g.version_no + ' 版') }}</span></div>
        </div>
      </router-link>
      <p v-if="!genealogies.length && !loading" class="muted">还没有公开谱书。</p>
    </section>

    <section class="card pad" style="margin-bottom: 24px">
      <h2 class="section-title">历史人物</h2>
      <div class="people-grid people-grid-4">
        <router-link v-for="p in people" :key="p.id" :to="'/view/person/' + p.id" class="person-tile">
          <img v-if="p.cover" class="person-tile-photo" :src="p.cover" :alt="p.name" />
          <span v-else class="person-tile-ph placeholder">{{ p.name.slice(0, 1) }}</span>
          <div class="person-tile-body">
            <h3>{{ p.name }}</h3>
            <p>{{ [p.alias && p.alias[0], p.years, p.native_place].filter(Boolean).join(' · ') || '生卒未详' }}</p>
            <span class="tag">{{ p.has_photo ? '有画像' : '历史人物' }}</span>
          </div>
        </router-link>
        <p v-if="!people.length && !loading" class="muted">暂无带照片的人物条目。</p>
      </div>
    </section>

    <section class="card pad" style="margin-bottom: 24px">
      <h2 class="section-title">谱中人物</h2>
      <div class="people-grid people-grid-4">
        <router-link v-for="p in showcasePeople" :key="p.id" :to="'/view/person/' + p.id" class="person-tile">
          <img v-if="p.cover" class="person-tile-photo" :src="p.cover" :alt="p.name" />
          <span v-else class="person-tile-ph placeholder">{{ p.name.slice(0, 1) }}</span>
          <div class="person-tile-body">
            <h3>{{ p.name }}</h3>
            <p>{{ [p.alias && p.alias[0], p.years, p.native_place].filter(Boolean).join(' · ') || '生卒未详' }}</p>
            <span class="tag">{{ p.has_photo ? '有照片' : '谱中人物' }}</span>
          </div>
        </router-link>
        <p v-if="!showcasePeople.length && !loading" class="muted">暂无谱中人物条目。</p>
      </div>
    </section>

    <section class="why-section">
      <h2 class="section-title">为什么要做电子谱</h2>
      <div class="why-grid">
        <div class="why-item" data-n="1"><span class="why-num">1</span><div class="why-body"><h3>老谱留不下影像</h3><p>纸谱只记世系、生卒、配氏子女，照片和声音都没处放。</p></div></div>
        <div class="why-item" data-n="2"><span class="why-num">2</span><div class="why-body"><h3>把人写活</h3><p>照片、影像、自己写的文字、家里人的评价，都挂在人名下面，点开就能看。</p></div></div>
        <div class="why-item" data-n="3"><span class="why-num">3</span><div class="why-body"><h3>改起来方便</h3><p>纸谱写错一个字常常要重抄一部，电子版改完重新发布，旧版次还留着。</p></div></div>
        <div class="why-item" data-n="4"><span class="why-num">4</span><div class="why-body"><h3>谁维护有记录</h3><p>每部谱有主事人，各房有维护人，谁补的、谁审的、谁发布的，都有记载。</p></div></div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { publicApi } from '../api/index.js';
import { store } from '../store.js';
import { bookLabel } from '../utils/bookLabel.js';

const router = useRouter();
const q = ref('');
const surnames = ref([]);
const genealogies = ref([]);
const people = ref([]);
const showcasePeople = ref([]);
const peopleCount = ref(0);
const halls = ref([]);
const loading = ref(true);

const firstId = computed(() => genealogies.value[0]?.id || '');
const hallUrl = computed(() => halls.value.length === 1 ? '/view/hall/' + halls.value[0].id : '/view/hall');
const hallTitle = computed(() => {
  const h = halls.value[0];
  if (!h) return '祠堂';
  return halls.value.length === 1 ? [h.name, h.hall_name].filter(Boolean).join(' · ') : '已公开的祠堂';
});
const hallSub = computed(() => {
  const h = halls.value[0];
  if (!h) return '祠堂照片、沿革说明、大事记与新闻';
  return halls.value.length === 1
    ? ([h.place, h.founded].filter(Boolean).join(' · ') || '祠堂照片、沿革说明、大事记与新闻')
    : ('共 ' + halls.value.length + ' 座，可按名称进入');
});
const suUrl = computed(() => firstId.value ? '/view/su/' + firstId.value : '/');
const treeUrl = computed(() => firstId.value ? '/view/tree/' + firstId.value : '/');
const stats = computed(() => ({
  surnames: surnames.value.length,
  genealogies: genealogies.value.length,
  updated: fmtDate(genealogies.value[0]?.updated_at),
}));

function fmtDate(s) {
  if (!s) return '—';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? '—' : d.toISOString().slice(0, 10);
}

function goSearch() {
  const word = q.value.trim();
  if (!word) return;
  router.push({ path: '/view/search', query: { q: word } });
}

function tileFromDetail(d) {
  const p = d.person || {};
  const photos = (p.media || []).filter((m) => m.type !== 'video' && m.src);
  return {
    id: p.id,
    name: p.name,
    alias: p.alias || [],
    years: p.years || '',
    native_place: p.native_place || '',
    cover: photos[0]?.src || '',
    has_photo: photos.length > 0,
  };
}

async function loadFeatured(ids) {
  const rows = [];
  for (const id of ids) {
    try {
      rows.push(tileFromDetail(await publicApi.person(id)));
    } catch { /* 单条取不到就跳过 */ }
  }
  return rows;
}

onMounted(async () => {
  try {
    const [s, g, h] = await Promise.all([publicApi.surnames(), publicApi.genealogies(), publicApi.halls()]);
    surnames.value = s.surnames || [];
    genealogies.value = g.genealogies || [];
    halls.value = h.halls || [];
    try {
      const listed = await publicApi.people();
      const all = listed.persons || [];
      peopleCount.value = all.length;
      people.value = await loadFeatured([
        'p-s-hist-hezhen',
        'p-s-hist-zhuge',
        'p-s-hist-libai',
        'p-s-hist-sushi',
        'p-s-hist-simaqian',
      ]);
      showcasePeople.value = await loadFeatured(['p-he-2024-0009']);
      if (!people.value.length) {
        const featuredIds = ['p-s-hist-hezhen', 'p-s-hist-zhuge', 'p-s-hist-libai', 'p-s-hist-sushi', 'p-s-hist-simaqian'];
        people.value = featuredIds.map((id) => all.find((p) => p.id === id)).filter(Boolean);
      }
    } catch { /* 人物列表取不到就留空 */ }
    if (!people.value.length && genealogies.value.length) {
      try {
        const l = await publicApi.lineage(genealogies.value[0].id, { depth: 2 });
        people.value = (l.lineage || []).slice(0, 4).map((n) => ({
          id: n.id, name: n.name, years: n.years, genealogy_name: genealogies.value[0].name,
        }));
      } catch { /* 世系取不到就留空 */ }
    }
  } finally {
    loading.value = false;
  }
});
</script>
