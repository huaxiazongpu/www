<template>
  <div class="person-page">
    <div class="crumb">
      <router-link to="/">首页</router-link><span class="sep">›</span>
      <router-link v-if="genealogy" :to="'/view/genealogy/' + genealogy.id">{{ genealogy.name }}</router-link>
      <span v-else>独立人物</span>
      <template v-if="genealogy">
        <span class="sep">›</span>
        <router-link :to="'/view/tree/' + genealogy.id">世系图</router-link>
      </template>
      <span class="sep">›</span>
      {{ person ? displayName : '人物' }}
    </div>
    <div v-if="loading" class="muted">加载中…</div>
    <div v-else-if="error" class="alert">{{ error }}</div>
    <template v-else-if="person">
      <section class="card person-hero">
        <img
          v-if="cover"
          class="person-photo"
          :src="cover"
          :alt="displayName + '肖像'"
          @click="preview = cover"
        />
        <div v-else class="person-photo person-photo-fallback">{{ displayName.slice(0, 1) }}</div>
        <div>
          <h1>{{ displayName }}</h1>
          <div class="sub">{{ heroSub }}</div>
          <div class="person-tags">
            <span v-if="person.surname" class="tag">{{ person.surname }}氏</span>
            <span class="tag tag-red">{{ person.spouse || '配氏未详' }}</span>
            <span class="tag">{{ person.native_place || '籍贯未详' }}</span>
            <span v-if="children.length" class="tag">{{ childCountLabel }}</span>
            <span v-if="person.bio" class="tag">原谱有传</span>
            <span v-if="person.memoir" class="tag">有自述</span>
            <span v-if="photos.length" class="tag">有照片</span>
            <span v-if="videos.length" class="tag">有影像</span>
            <span class="tag">公开</span>
          </div>
        </div>
      </section>

      <nav class="section-nav">
        <a href="#bio">生平</a>
        <a href="#memoir">自传</a>
        <a href="#media">照片与影像</a>
        <a href="#comments">他人评价</a>
        <a href="#relations">亲属关系</a>
        <a href="#lineage" @click="openLineage">世系图</a>
        <a href="#sources">来源</a>
      </nav>

      <section class="card pad person-lineage" :class="{ collapsed: !lineageOpen }" id="lineage">
        <div class="person-lineage-head">
          <h2 class="section-title">{{ lineageOpen ? lineageTitle : '世系图' }}</h2>
          <div class="person-lineage-tools">
            <div class="style-switch">
              <button type="button" :class="{ on: kinView === 'descendants' }" @click="setKin('descendants')">子孙关系</button>
              <button type="button" :class="{ on: kinView === 'ancestors' }" @click="setKin('ancestors')">父亲祖辈</button>
            </div>
            <div class="style-switch">
              <button type="button" :class="{ on: chartMode === 'su' }" @click="setChart('su')">苏式图</button>
              <button type="button" :class="{ on: chartMode === 'tree' }" @click="setChart('tree')">树型图</button>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" @click="toggleLineage">
              {{ lineageOpen ? '收起' : '展开查看' }}
            </button>
          </div>
        </div>
        <p v-if="!lineageOpen" class="small muted lineage-collapsed-hint">点开后可看此人的苏式图和树型图。</p>
        <template v-else>
          <div v-if="lineageLoading" class="su-empty">世系加载中…</div>
          <div v-else-if="lineageError" class="alert">{{ lineageError }}</div>
          <div v-else-if="chartMode === 'tree' && lineage.length" class="tree">
            <ul>
              <LineageNode v-for="n in lineage" :key="n.id" :node="n" :genealogy-id="genealogy ? genealogy.id : ''" />
            </ul>
          </div>
          <template v-else-if="chartMode === 'su' && lineage.length">
            <div class="sheet-scroll">
              <div class="su-sheet">
                <div class="su-frame" v-html="suHtml"></div>
                <div class="su-foot">{{ suFooter }}</div>
              </div>
            </div>
          </template>
          <p v-else class="su-empty">{{ lineageEmpty }}</p>
          <p v-if="!lineageLoading && !lineageError && lineageHint" class="small muted" style="margin:10px 0 0">{{ lineageHint }}</p>
        </template>
      </section>

      <div class="cols">
        <div>
          <section class="card pad" id="bio" style="margin-bottom:18px">
            <h2 class="section-title">生平</h2>
            <template v-if="bioParas.length">
              <p v-for="(para, i) in bioParas" :key="'bio-' + i">{{ para }}</p>
            </template>
            <p v-else class="muted">这条人物条目没有收录生平。</p>
          </section>

          <section class="card pad" id="memoir" style="margin-bottom:18px">
            <h2 class="section-title">自传 · 自述</h2>
            <blockquote v-if="memoirParas.length" class="quote-block">
              <p v-for="(para, i) in memoirParas" :key="'memoir-' + i">{{ para }}</p>
              <div class="quote-sign">—— {{ displayName }} 自述</div>
            </blockquote>
            <p v-else class="muted">这条人物条目没有收录自述。</p>
          </section>

          <section class="card pad" id="media" style="margin-bottom:18px">
            <h2 class="section-title">照片与影像</h2>
            <template v-for="video in videos" :key="video.src + video.title">
              <video class="media-video" controls preload="metadata" :poster="video.poster || undefined">
                <source :src="video.src" :type="videoType(video.src)">
                当前浏览器不支持视频播放。
              </video>
              <p class="small muted" style="margin:8px 0 14px">{{ mediaCaption(video) }}</p>
            </template>
            <div v-if="photos.length" class="media-grid">
              <figure v-for="photo in photos" :key="photo.src + photo.title" class="media-item">
                <img :src="photo.src" :alt="mediaCaption(photo)" @click="preview = photo.src" />
                <figcaption>{{ mediaCaption(photo) }}</figcaption>
              </figure>
            </div>
            <p v-if="!photos.length && !videos.length" class="muted">这条人物条目没有收录照片或影像。</p>
            <p v-else class="small muted" style="margin:10px 0 0">点照片可放大查看。</p>
          </section>

          <section class="card pad" id="comments" style="margin-bottom:18px">
            <h2 class="section-title">他人评价</h2>
            <div v-if="comments.length">
              <div v-for="c in comments" :key="c.id" class="eval-item">
                <p>“{{ c.text }}”</p>
                <div class="eval-author">
                  {{ c.author_name }}<template v-if="c.relation"> · {{ c.relation }}</template>
                  <span>{{ c.source }}</span>
                </div>
              </div>
            </div>
            <p v-else class="muted">这条人物条目没有收录他人评价。</p>
            <div v-if="store.user" class="comment-form">
              <div class="field"><label>写下评论</label><textarea v-model="commentForm.text" rows="3" placeholder="写下对这个人的评价"></textarea></div>
              <div class="form-grid">
                <div class="field"><label>与此人关系</label><input v-model="commentForm.relation" placeholder="如 长子、族侄" /></div>
                <div class="field"><label>来源</label><input v-model="commentForm.source" placeholder="如 口述、族谱附记" /></div>
              </div>
              <button class="btn" @click="addComment" :disabled="commentBusy || !commentForm.text.trim()">
                {{ commentBusy ? '提交中…' : '添加评论' }}
              </button>
            </div>
            <p v-else class="muted" style="margin-top:12px">登录后可以添加评论。<router-link to="/login" class="inline-link">去登录</router-link></p>
          </section>

          <section class="card pad" id="relations">
            <h2 class="section-title">亲属关系</h2>
            <ul v-if="relationRows.length" class="relation-list">
              <li v-for="row in relationRows" :key="row.key">
                <span class="rel-type" :class="row.cls">{{ row.type }}</span>
                <span>
                  <template v-if="row.person">
                    <router-link :to="'/view/person/' + row.person.id">{{ clanName(row.person, !!genealogy) }}</router-link>
                    <template v-if="relExtra(row.person)">（{{ relExtra(row.person) }}）</template>
                  </template>
                  <template v-else>{{ row.text }}</template>
                </span>
              </li>
            </ul>
            <p v-else class="muted">这条人物条目没有录入亲属关系。</p>
          </section>
        </div>

        <aside class="card pad" id="sources">
          <h2 class="section-title">维护人</h2>
          <div v-if="maintainers.length">
            <div v-for="m in maintainers" :key="m.id + m.role" class="source-item">
              <router-link :to="'/view/user/' + m.id">{{ m.name }}</router-link>
              <span class="muted"> · {{ m.role }}</span>
            </div>
          </div>
          <p v-else class="muted small">这条人物条目还没有登记维护人。</p>
          <hr class="aside-sep">
          <h2 class="section-title">来源出处</h2>
          <div v-if="person.sources && person.sources.length">
            <div class="source-item" v-for="(s, i) in person.sources" :key="i">
              <b>{{ s.vol || '出处' }}</b><br>
              <span class="muted">{{ [s.page, s.quote].filter(Boolean).join('，') || '已标注来源' }}</span>
            </div>
          </div>
          <p v-else class="muted small">这条人物条目还没有标注谱书出处。</p>
          <div class="source-item">
            <b>自述与评价</b><br>
            <span class="muted">{{ person.memoir ? '含本人自述' : '无自述' }}、{{ comments.length }} 条他人评价</span>
          </div>
          <hr class="aside-sep">
          <h2 class="section-title">所属谱书</h2>
          <p v-if="genealogy" class="small">
            <router-link :to="'/view/genealogy/' + genealogy.id">{{ genealogy.name }}</router-link><br>
            <span class="muted">{{ genealogy.version || genealogy.place || '' }}</span>
          </p>
          <p v-else class="small muted">独立人物档案，尚未挂进谱书。</p>
          <router-link
            v-if="genealogy"
            class="btn btn-ghost btn-sm"
            :to="'/view/tree/' + genealogy.id"
            style="margin-top:12px"
          >返回世系图</router-link>
          <router-link
            v-else
            class="btn btn-ghost btn-sm"
            to="/"
            style="margin-top:12px"
          >返回首页</router-link>
          <p class="small muted" style="margin-top:16px">发现条目有误？请到录入端提交更正，本站不直接改谱。</p>
        </aside>
      </div>

      <div class="lightbox" :class="{ show: !!preview }" @click="preview = ''">
        <img v-if="preview" :src="preview" alt="照片放大" />
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { publicApi, personApi } from '../api/index.js';
import { store, notify } from '../store.js';
import LineageNode from '../components/LineageNode.vue';
import { renderSu } from '../utils/suRender.js';
import { clanName, fullName, mapClanLineage } from '../utils/personName.js';

const route = useRoute();
const router = useRouter();
const person = ref(null);
const genealogy = ref(null);
const father = ref(null);
const children = ref([]);
const siblings = ref([]);
const grandchildren = ref([]);
const comments = ref([]);
const maintainers = ref([]);
const loading = ref(true);
const error = ref('');
const preview = ref('');
const commentBusy = ref(false);
const commentForm = reactive({ text: '', relation: '', source: '' });
const kinView = ref(route.query.kin === 'ancestors' ? 'ancestors' : 'descendants');
const chartMode = ref(route.query.chart === 'tree' ? 'tree' : 'su');
const lineage = ref([]);
const lineageLoading = ref(false);
const lineageError = ref('');
const lineageTotal = ref(0);
const lineageOpen = ref(false);
const lineageLoadedKey = ref('');

const photos = computed(() => (person.value?.media || []).filter((m) => m.type !== 'video'));
const videos = computed(() => (person.value?.media || []).filter((m) => m.type === 'video'));
const cover = computed(() => photos.value[0]?.src || '');
const genderLabel = computed(() => ({ male: '男', female: '女' }[person.value?.gender] || ''));
const aliasText = computed(() => (person.value?.alias || []).join('、'));
const displayName = computed(() => clanName(person.value, !!genealogy.value));
const heroSub = computed(() => {
  const p = person.value;
  if (!p) return '';
  return [genderLabel.value, aliasText.value, p.years, p.native_place, p.rank].filter(Boolean).join(' · ');
});
const bioParas = computed(() => splitParas(person.value?.bio));
const memoirParas = computed(() => splitParas(person.value?.memoir));
const childCountLabel = computed(() => {
  const n = children.value.length;
  const sons = children.value.filter((c) => c.gender !== 'female').length;
  const daughters = children.value.filter((c) => c.gender === 'female').length;
  if (daughters && !sons) return '女' + cnNum(n) + '人';
  if (sons && !daughters) return '子' + cnNum(n) + '人';
  return '子女' + cnNum(n) + '人';
});
const relationRows = computed(() => {
  const rows = [];
  if (father.value) rows.push({ key: 'f-' + father.value.id, type: '父', cls: 'rel-parent', person: father.value });
  if (person.value?.spouse) rows.push({ key: 'spouse', type: '配', cls: 'rel-spouse', text: person.value.spouse });
  children.value.forEach((c) => {
    rows.push({
      key: 'c-' + c.id,
      type: c.gender === 'female' ? '女' : '子',
      cls: 'rel-child',
      person: c,
    });
  });
  siblings.value.forEach((s) => {
    rows.push({
      key: 's-' + s.id,
      type: siblingLabel(s),
      cls: 'rel-sib',
      person: s,
    });
  });
  grandchildren.value.forEach((g) => {
    rows.push({
      key: 'g-' + g.id,
      type: g.gender === 'female' ? '孙女' : '孙',
      cls: 'rel-child',
      person: g,
    });
  });
  return rows;
});
const lineageTitle = computed(() => {
  const name = displayName.value || '此人';
  return kinView.value === 'ancestors' ? name + ' · 父亲祖辈' : name + ' · 子孙关系';
});
const lineageEmpty = computed(() => (
  kinView.value === 'ancestors' ? '暂无父亲祖辈记录。' : '暂无子孙关系记录。'
));
const TREE_DEPTH = 16;
const SU_DEPTH = 8;
const ANCESTOR_DEPTH = 12;

const lineageHint = computed(() => {
  if (!lineage.value.length) return '';
  if (kinView.value === 'ancestors' && lineageTotal.value <= 1) return '尚未录入父亲，图中先显示本人。';
  if (kinView.value === 'descendants' && lineageTotal.value <= 1) return '尚未录入子女，图中先显示本人。';
  if (chartMode.value === 'tree') {
    return '共 ' + lineageTotal.value + ' 人。点左侧加减可在本页收起或展开；超过 ' + TREE_DEPTH + ' 世再点「展开此支」。点姓名可打开对应人物页。';
  }
  return '共 ' + lineageTotal.value + ' 人。点姓名可打开对应人物页。';
});
const su = computed(() => renderSu({
  lineage: lineage.value,
  rootId: lineage.value[0]?.id || '',
  maxDepth: kinView.value === 'ancestors' ? ANCESTOR_DEPTH : SU_DEPTH,
  title: lineageTitle.value,
  personHref: (id) => '/view/person/' + encodeURIComponent(id),
}));
const suHtml = computed(() => su.value.html);
const suFooter = computed(() => su.value.footer);

function splitParas(text) {
  return String(text || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
}

function cnNum(n) {
  return ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][n] || String(n);
}

function mediaCaption(m) {
  return [m.title, m.note].filter(Boolean).join(' · ') || person.value?.name || '';
}

function videoType(src) {
  return /\.webm($|\?)/i.test(src) ? 'video/webm' : 'video/mp4';
}

function relExtra(p) {
  const alias = (p.alias || []).map((a) => String(a).replace(/^字/, '')).filter(Boolean).join('、');
  return [alias ? '字' + alias : '', p.years].filter(Boolean).join('，');
}

function siblingLabel(s) {
  const me = person.value;
  const older = me?.birth_year != null && s.birth_year != null ? s.birth_year < me.birth_year : null;
  if (s.gender === 'female') {
    if (older === true) return '姊';
    if (older === false) return '妹';
    return '姊妹';
  }
  if (older === true) return '兄';
  if (older === false) return '弟';
  return '兄弟';
}

function chartQuery(extra = {}) {
  return { ...route.query, kin: kinView.value, chart: chartMode.value, ...extra };
}

function lineageDepth() {
  if (kinView.value === 'ancestors') return ANCESTOR_DEPTH;
  return chartMode.value === 'su' ? SU_DEPTH : TREE_DEPTH;
}

function lineageKey() {
  return [route.params.id, kinView.value, chartMode.value, lineageDepth()].join('|');
}

function openLineage() {
  lineageOpen.value = true;
  loadLineage();
}

function toggleLineage() {
  if (lineageOpen.value) {
    lineageOpen.value = false;
    return;
  }
  openLineage();
}

function setKin(view) {
  kinView.value = view;
  router.replace({ query: chartQuery(), hash: '#lineage' });
  openLineage();
}

function setChart(mode) {
  chartMode.value = mode;
  router.replace({ query: chartQuery(), hash: '#lineage' });
  openLineage();
}

async function loadLineage() {
  if (!route.params.id || !lineageOpen.value) return;
  const key = lineageKey();
  if (lineageLoadedKey.value === key && lineage.value.length) return;
  lineageLoading.value = true;
  lineageError.value = '';
  try {
    const depth = lineageDepth();
    const d = await publicApi.personLineage(route.params.id, { view: kinView.value, depth });
    lineage.value = genealogy.value ? mapClanLineage(d.lineage || []) : (d.lineage || []);
    lineageTotal.value = d.total || 0;
    lineageLoadedKey.value = key;
  } catch (e) {
    lineage.value = [];
    lineageLoadedKey.value = '';
    lineageError.value = e.message || '世系加载失败';
  } finally {
    lineageLoading.value = false;
  }
}

async function load() {
  loading.value = true;
  error.value = '';
  preview.value = '';
  kinView.value = route.query.kin === 'ancestors' ? 'ancestors' : 'descendants';
  chartMode.value = route.query.chart === 'tree' ? 'tree' : 'su';
  lineageOpen.value = false;
  lineage.value = [];
  lineageLoadedKey.value = '';
  lineageError.value = '';
  try {
    const d = await publicApi.person(route.params.id);
    person.value = d.person;
    genealogy.value = d.genealogy;
    father.value = d.father;
    children.value = d.children || [];
    siblings.value = d.siblings || [];
    grandchildren.value = d.grandchildren || [];
    comments.value = d.comments || [];
    maintainers.value = d.maintainers || [];
    setPersonTitle();
  } catch (e) {
    person.value = null;
    lineage.value = [];
    error.value = e.message || '加载失败';
  } finally {
    loading.value = false;
  }
}

function setPersonTitle() {
  if (!person.value) return;
  document.title = fullName(person.value) + (genealogy.value ? ' · ' + genealogy.value.name : '') + ' · 华夏总谱';
}

function onKey(e) {
  if (e.key === 'Escape') preview.value = '';
}

onMounted(() => {
  load();
  document.addEventListener('keydown', onKey);
});
onUnmounted(() => document.removeEventListener('keydown', onKey));
watch(() => route.params.id, load);
watch(() => [route.query.kin, route.query.chart], () => {
  const nextKin = route.query.kin === 'ancestors' ? 'ancestors' : 'descendants';
  const nextChart = route.query.chart === 'tree' ? 'tree' : 'su';
  if (nextKin === kinView.value && nextChart === chartMode.value) return;
  const needReload = nextKin !== kinView.value || (kinView.value === 'descendants' && nextChart !== chartMode.value);
  kinView.value = nextKin;
  chartMode.value = nextChart;
  if (!loading.value && lineageOpen.value && needReload) loadLineage();
});
watch(() => route.fullPath, () => { if (!loading.value) setPersonTitle(); });

async function addComment() {
  const text = commentForm.text.trim();
  if (!text) return;
  commentBusy.value = true;
  try {
    const r = await personApi.addComment(route.params.id, {
      text,
      relation: commentForm.relation.trim(),
      source: commentForm.source.trim(),
    });
    comments.value = [r.comment, ...comments.value];
    commentForm.text = '';
    commentForm.relation = '';
    commentForm.source = '';
    notify('评论已添加');
  } catch (err) {
    notify('评论失败：' + err.message, 'error');
  } finally {
    commentBusy.value = false;
  }
}
</script>
