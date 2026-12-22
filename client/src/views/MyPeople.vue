<template>
  <div>
    <div class="page-head">
      <h1>我的人物</h1>
      <router-link to="/people/new" class="btn">添加人物</router-link>
    </div>
    <p class="muted">每个人都是一份独立档案。本人、祖先、族人都可以由你来写，不必等本人自己注册。</p>
    <div v-if="error" class="alert">{{ error }}</div>
    <div v-if="loading" class="muted">加载中…</div>
    <div v-else-if="!list.length" class="card pad empty-state">
      <p>还没有人物。可以先给自己或祖先建档，照片、影像和生平都可以填写。</p>
      <router-link to="/people/new" class="btn">添加人物</router-link>
    </div>
    <div v-else class="card pad">
      <router-link v-for="p in list" :key="p.id" :to="'/persons/' + p.id" class="book-item">
        <div class="book-cover">
          <span class="bc-name">{{ (p.name || '人').slice(0, 2) }}</span>
          <span class="bc-sub">{{ kindLabel(p.kind) }}</span>
        </div>
        <div class="book-main">
          <h3>{{ p.name }}</h3>
          <p>{{ kindLabel(p.kind) }} · {{ p.genealogy_id ? '已挂谱' : '独立档案' }} · {{ p.native_place || '籍贯未填' }}</p>
          <div class="book-meta">
            <span class="tag" :class="p.status === 'published' ? 'tag-pub' : 'tag-draft'">
              {{ p.status === 'published' ? '已发布' : '草稿' }}
            </span>
            <span>{{ (p.media || []).filter((m) => m.type !== 'video').length }} 张照片</span>
            <span>{{ (p.media || []).filter((m) => m.type === 'video').length }} 段影像</span>
          </div>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { personApi } from '../api/index.js';

const list = ref([]);
const loading = ref(true);
const error = ref('');

function kindLabel(kind) {
  return { self: '本人', ancestor: '祖先', relative: '族人' }[kind] || '族人';
}

onMounted(async () => {
  try {
    list.value = (await personApi.list()).persons || [];
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});
</script>
