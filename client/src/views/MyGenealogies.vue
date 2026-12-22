<template>
  <div>
    <div class="page-head">
      <h1>我的谱书</h1>
      <div class="head-actions">
        <router-link to="/halls/new" class="btn ghost">新建祠堂</router-link>
        <router-link to="/people/new" class="btn ghost">添加人物</router-link>
        <router-link to="/genealogies/new" class="btn">新建谱书</router-link>
      </div>
    </div>
    <div v-if="error" class="alert">{{ error }}</div>
    <div v-if="loading" class="muted">加载中…</div>
    <div v-else-if="!list.length" class="card pad empty-state">
      <p>还没有谱书。新建一部之后，就可以添加族人，再用父子关系把他们连成世系。</p>
      <router-link to="/genealogies/new" class="btn">新建谱书</router-link>
    </div>
    <div v-else class="card pad">
      <router-link v-for="g in list" :key="g.id" :to="'/genealogies/' + g.id" class="book-item">
        <div class="book-cover">
          <span class="bc-name">{{ bookLabel(g).name }}</span>
          <span class="bc-sub">{{ bookLabel(g).sub }}</span>
        </div>
        <div class="book-main">
          <h3>{{ g.name }}</h3>
          <p>{{ g.surname_name || g.surname_id }} · {{ g.branch || '未分房支' }} · {{ g.place || '未填地域' }}</p>
          <div class="book-meta">
            <span class="tag" :class="g.status === 'published' ? 'tag-pub' : 'tag-draft'">
              {{ g.status === 'published' ? '已发布 · 第 ' + (g.version_no || 1) + ' 版' : '草稿' }}
            </span>
            <span>{{ g.person_count }} 人</span>
            <span>更新于 {{ fmt(g.updated_at) }}</span>
          </div>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { genealogyApi } from '../api/index.js';
import { bookLabel } from '../utils/bookLabel.js';

const list = ref([]);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    list.value = (await genealogyApi.list()).genealogies;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});

function fmt(v) {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('zh-CN');
}
</script>
