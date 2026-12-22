<template>
  <div>
    <div class="crumb">
      <router-link to="/">首页</router-link><span class="sep">›</span>祠堂
    </div>
    <div class="page-head"><h1>祠堂</h1></div>
    <div v-if="loading" class="muted">加载中…</div>
    <div v-else-if="error" class="alert">{{ error }}</div>
    <div v-else-if="!halls.length" class="card pad empty-state">
      <p>还没有公开的祠堂。</p>
    </div>
    <div v-else class="cards">
      <router-link v-for="h in halls" :key="h.id" :to="'/view/hall/' + h.id" class="card pad gene-card">
        <img v-if="h.cover" :src="h.cover" :alt="h.name" class="hall-list-cover" />
        <h3>{{ h.name }}</h3>
        <p>{{ [h.hall_name, h.place, h.founded].filter(Boolean).join(' · ') || '祠堂' }}</p>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { publicApi } from '../api/index.js';

const halls = ref([]);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    halls.value = (await publicApi.halls()).halls || [];
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});
</script>
