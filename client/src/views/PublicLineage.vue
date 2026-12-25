<template>
  <div>
    <div class="crumb">
      <router-link to="/">首页</router-link><span class="sep">›</span>
      <router-link :to="'/view/genealogy/' + gid">{{ genealogy ? genealogy.name : '谱书' }}</router-link><span class="sep">›</span>
      世系图
    </div>

    <div class="style-switch">
      <router-link :to="{ path: '/view/tree/' + gid, query: $route.query }" :class="{ on: mode === 'tree' }">横排世系树</router-link>
      <router-link :to="{ path: '/view/su/' + gid, query: $route.query }" :class="{ on: mode === 'su' }">苏式垂珠图</router-link>
    </div>

    <div class="page-head">
      <h1>{{ genealogy ? genealogy.name : '世系图' }} · {{ mode === 'su' ? '苏式垂珠图' : '横排世系树' }}</h1>
      <p v-if="genealogy">{{ genealogy.era || '' }}{{ genealogy.place ? ' · ' + genealogy.place : '' }}　共 {{ total }} 位公开人物</p>
    </div>

    <div class="tree-toolbar">
      <label>起祖</label>
      <select v-model="rootId" @change="reload">
        <option value="">全谱</option>
        <option v-for="r in rootOptions" :key="r.id" :value="r.id">{{ r.label }}</option>
      </select>
      <label>显示至</label>
      <select v-model.number="depth" @change="reload">
        <option v-for="d in depthOptions" :key="d" :value="d">{{ depthLabel(d) }}世</option>
      </select>
      <input v-model="findText" type="text" placeholder="在世系中找姓名" />
      <span class="tree-legend">{{ mode === 'su' ? '每页四五世 · 点姓名看人物详情' : '点姓名看人物详情' }}</span>
    </div>

    <div v-if="loading" class="su-empty">加载中…</div>
    <div v-else-if="error" class="alert">{{ error }}</div>

    <!-- 横排世系树 -->
    <div v-if="mode === 'tree' && lineage.length" class="tree" @input="onFind">
      <ul>
        <LineageNode v-for="n in filteredLineage" :key="n.id" :node="n" :genealogy-id="gid" />
      </ul>
    </div>

    <!-- 苏式垂珠图 -->
    <template v-if="mode === 'su'">
      <div class="sheet-scroll">
        <div class="su-sheet">
          <div class="su-frame" v-html="suHtml"></div>
          <div class="su-foot">{{ suFooter }}</div>
        </div>
      </div>
    </template>

    <p v-if="!loading && !lineage.length && !error" class="su-empty">这部谱暂无公开世系数据</p>
    <p class="small muted" style="margin-top:14px">世系图只读，更正需通过录入端提交；每条记录的人物页都附原谱卷次与页码。</p>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { publicApi } from '../api/index.js';
import LineageNode from '../components/LineageNode.vue';
import { renderSu, suRootOptions } from '../utils/suRender.js';
import { mapClanLineage } from '../utils/personName.js';

const props = defineProps({ mode: { type: String, default: 'tree' } });
const route = useRoute();
const gid = computed(() => route.params.id);
const loading = ref(true);
const error = ref('');
const genealogy = ref(null);
const lineage = ref([]);
const total = ref(0);
const rootId = ref(route.query.root ? String(route.query.root) : '');
const depth = ref(route.query.depth ? Number(route.query.depth) : (props.mode === 'su' ? 8 : 3));
const depthOptions = computed(() => (props.mode === 'su' ? [3, 4, 5, 6, 7, 8] : [3, 4, 5, 6, 8, 10, 12]));
const CN_DEPTH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
function depthLabel(d) {
  return CN_DEPTH[d] || String(d);
}
const findText = ref('');

const rootOptions = computed(() => suRootOptions(lineage.value));

const filteredLineage = computed(() => {
  const q = findText.value.trim();
  if (!q) return lineage.value;
  function filt(nodes) {
    return nodes.map((n) => {
      const kids = filt(n.children || []);
      const hit = n.name.includes(q) || (n.full_name || '').includes(q) || (n.alias || []).some((a) => a.includes(q));
      if (hit || kids.length) return { ...n, children: kids };
      return null;
    }).filter(Boolean);
  }
  return filt(lineage.value);
});

const su = computed(() => renderSu({
  lineage: lineage.value,
  rootId: rootId.value,
  maxDepth: depth.value,
  title: genealogy.value ? genealogy.value.name : '',
  personHref: (id) => '/view/person/' + encodeURIComponent(id),
}));
const suHtml = computed(() => su.value.html);
const suFooter = computed(() => su.value.footer);

function reload() {
  error.value = '';
  loading.value = true;
  publicApi.lineage(gid.value, { root: rootId.value, depth: depth.value })
    .then((d) => {
      genealogy.value = d.genealogy;
      lineage.value = mapClanLineage(d.lineage || []);
      total.value = d.total || 0;
    })
    .catch((e) => { error.value = e.message || '加载世系失败'; })
    .finally(() => { loading.value = false; });
}

function onFind() { /* 输入触发 computed 重算，此处仅占位 */ }

function applyQuery() {
  rootId.value = route.query.root ? String(route.query.root) : '';
  const qDepth = Number(route.query.depth);
  if (Number.isFinite(qDepth) && qDepth > 0) depth.value = qDepth;
  else depth.value = props.mode === 'su' ? 8 : 3;
}

onMounted(() => {
  applyQuery();
  reload();
});
watch(() => [route.params.id, route.query.root, route.query.depth, props.mode].join('|'), () => {
  applyQuery();
  reload();
});
</script>

<style scoped>
.style-switch { display: inline-flex; border: 1px solid #d8b6a9; border-radius: 6px; overflow: hidden; margin-bottom: 16px; }
.style-switch a { padding: 7px 18px; color: var(--ink-2); text-decoration: none; font-size: 13px; background: #fff; border-right: 1px solid #d8b6a9; }
.style-switch a:last-child { border-right: none; }
.style-switch a.on { background: var(--red); color: #fff; }
.sheet-scroll { overflow-x: auto; padding: 4px 0 12px; }
.su-sheet { min-width: 0; max-width: 100%; width: 100%; margin: 0 auto; }
.su-foot { text-align: center; color: var(--ink-3); font-size: 12px; margin-top: 10px; }
.su-empty { padding: 30px; text-align: center; color: var(--ink-3); }
</style>
