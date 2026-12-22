<template>
  <div>
    <div class="page-head">
      <h1>我的祠堂</h1>
      <router-link to="/halls/new" class="btn">新建祠堂</router-link>
    </div>
    <div v-if="error" class="alert">{{ error }}</div>
    <div v-if="loading" class="muted">加载中…</div>
    <div v-else-if="!list.length" class="card pad empty-state">
      <p>还没有祠堂。名称、说明、照片和影像都可以自己填写。</p>
      <router-link to="/halls/new" class="btn">新建祠堂</router-link>
    </div>
    <div v-else class="card pad">
      <router-link v-for="h in list" :key="h.id" :to="'/halls/' + h.id" class="book-item">
        <div class="book-cover">
          <span class="bc-name">{{ (h.hall_name || h.name || '祠').slice(0, 4) }}</span>
          <span class="bc-sub">{{ h.place || '祠堂' }}</span>
        </div>
        <div class="book-main">
          <h3>{{ h.name }}</h3>
          <p>{{ h.hall_name || '未填堂号' }} · {{ h.place || '未填所在' }}</p>
          <div class="book-meta">
            <span class="tag" :class="h.status === 'published' ? 'tag-pub' : 'tag-draft'">
              {{ h.status === 'published' ? '已发布' : '草稿' }}
            </span>
            <span>{{ (h.photos || []).length }} 张照片</span>
            <span>{{ (h.videos || []).length }} 段影像</span>
          </div>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { hallApi } from '../api/index.js';

const list = ref([]);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    list.value = (await hallApi.list()).halls;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});
</script>
