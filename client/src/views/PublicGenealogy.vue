<template>
  <div>
    <div class="crumb">
      <router-link to="/">首页</router-link><span class="sep">›</span>
      <router-link :to="'/view/surname/' + (g ? g.surname_id : '')">{{ surnameLabel }}</router-link><span class="sep">›</span>
      {{ g ? g.name : '谱书' }}
    </div>
    <div v-if="loading" class="muted">加载中…</div>
    <div v-else-if="error" class="alert">{{ error }}</div>
    <template v-else-if="g">
      <div class="page-head genealogy-head">
        <div>
          <h1>{{ g.name }}</h1>
          <p>{{ [g.era, g.place].filter(Boolean).join(' · ') }} · 已录 {{ g.person_count }} 人</p>
        </div>
        <router-link :to="'/view/tree/' + g.id" class="btn">查看世系图 →</router-link>
      </div>

      <div class="cols">
        <div>
          <section class="card pad" style="margin-bottom: 18px">
            <h2 class="section-title">谱书概览</h2>
            <table class="meta-table">
              <tbody>
                <tr><th>谱名</th><td>{{ g.name }}</td></tr>
                <tr><th>支派</th><td>{{ g.branch || '未分房支' }}</td></tr>
                <tr><th>版本</th><td>{{ g.version || ('第 ' + g.version_no + ' 版') }}</td></tr>
                <tr>
                  <th>始迁祖</th>
                  <td v-if="g.founder">
                    <router-link :to="'/view/person/' + g.founder.id">{{ g.founder.given_name || g.founder.name }}</router-link>
                    <span v-if="founderNote">（{{ founderNote }}）</span>
                  </td>
                  <td v-else>未详</td>
                </tr>
                <tr><th>编者</th><td>{{ g.editor || '未填' }}</td></tr>
                <tr><th>来源</th><td>{{ g.source_type || '未填' }}</td></tr>
                <tr v-if="g.hall_id"><th>祠堂</th><td><router-link :to="'/view/hall/' + g.hall_id">查看祠堂</router-link></td></tr>
                <tr><th>收录范围</th><td>{{ g.person_count }} 条人物条目</td></tr>
              </tbody>
            </table>
          </section>

          <section class="card pad" :style="g.description ? 'margin-bottom: 18px' : ''">
            <h2 class="section-title">卷次目录</h2>
            <ul v-if="g.volumes && g.volumes.length" class="volume-list">
              <li v-for="(v, i) in g.volumes" :key="i">
                <router-link :to="'/view/tree/' + g.id">
                  <span class="vol-no">卷{{ volumeNo(v, i) }}</span>{{ volumeTitle(v) }}
                </router-link>
                <span v-if="volumePages(v)">{{ volumePages(v) }} 页</span>
              </li>
            </ul>
            <p v-else class="small muted">这部谱还没有卷次目录。</p>
          </section>

          <section v-if="g.description" class="card pad">
            <h2 class="section-title">简介</h2>
            <p class="prose" style="white-space: pre-wrap; line-height: 1.9">{{ g.description }}</p>
          </section>
        </div>

        <aside class="card pad">
          <h2 class="section-title">从这里开始看</h2>
          <p class="small muted">世系图按世代一层层展开，点姓名看人物详情，点左侧方框折叠分支。</p>
          <div class="genealogy-aside-actions">
            <router-link :to="'/view/tree/' + g.id" class="btn btn-sm">横排世系树</router-link>
            <router-link :to="'/view/su/' + g.id" class="btn btn-ghost btn-sm">苏式垂珠图</router-link>
          </div>
          <hr class="aside-sep">
          <h2 class="section-title">人物举例</h2>
          <div v-for="p in (g.examples || [])" :key="p.id" class="mini-person">
            <span class="mini-photo placeholder">{{ (p.given_name || p.name).slice(0, 1) }}</span>
            <div class="mini-body">
              <router-link :to="'/view/person/' + p.id">{{ p.given_name || p.name }}</router-link>
              （{{ p.gen }}世）<br>
              {{ p.spouse || '配氏未详' }} · {{ p.years || '生卒未详' }}
            </div>
          </div>
          <p v-if="!(g.examples && g.examples.length)" class="small muted">这部谱还没有公开人物。</p>
          <hr class="aside-sep">
          <p class="small muted">条目都可回溯到卷次和页码，方便对照原谱。</p>
        </aside>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { publicApi } from '../api/index.js';

const route = useRoute();
const g = ref(null);
const loading = ref(true);
const error = ref('');

const surnameLabel = computed(() => {
  if (!g.value) return '';
  return g.value.surname_name ? g.value.surname_name + '氏' : (g.value.surname_id || '');
});

const founderNote = computed(() => {
  const f = g.value?.founder;
  if (!f) return '';
  const alias = (f.alias || []).join('、');
  return [alias, f.years].filter(Boolean).join('，');
});

function volumeNo(v, i) {
  if (v && typeof v === 'object' && v.no != null) return v.no;
  return i + 1;
}
function volumeTitle(v) {
  if (typeof v === 'string') return v;
  return v?.title || v?.name || '';
}
function volumePages(v) {
  if (v && typeof v === 'object' && v.pages != null) return v.pages;
  return '';
}

onMounted(async () => {
  try {
    const d = await publicApi.genealogy(route.params.id);
    g.value = d.genealogy;
  } catch (e) {
    error.value = e.message || '加载失败';
  } finally {
    loading.value = false;
  }
});
</script>
