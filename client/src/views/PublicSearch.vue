<template>
  <div>
    <div class="page-head"><h1>检索</h1><p>按姓名、字/号、籍贯、行第检索公开人物</p></div>
    <div class="search-bar">
      <input v-model="q" type="text" @keyup.enter="doSearch" placeholder="输入姓名或关键词" />
      <button class="btn" @click="doSearch">检索</button>
    </div>
    <div v-if="loading" class="muted">检索中…</div>
    <div v-else-if="searched && !results.length" class="muted empty-state">没有找到匹配的人物。</div>
    <div v-else class="card pad">
      <router-link v-for="r in results" :key="r.id" :to="'/view/person/' + r.id" class="result-item">
        <h3>{{ r.name }} <span class="tag">{{ r.genealogy_name }}</span></h3>
        <p>{{ (r.alias || []).join('、') }} · {{ r.years || r.native_place || r.rank || '' }}</p>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { publicApi } from '../api/index.js';

const route = useRoute();
const router = useRouter();
const q = ref(route.query.q ? String(route.query.q) : '');
const results = ref([]);
const loading = ref(false);
const searched = ref(false);

function doSearch() {
  const word = q.value.trim();
  if (!word) return;
  loading.value = true;
  searched.value = true;
  router.replace({ path: '/view/search', query: { q: word } });
  publicApi.search(word)
    .then((d) => { results.value = d.results || []; })
    .finally(() => { loading.value = false; });
}

onMounted(() => { if (q.value) doSearch(); });
</script>
