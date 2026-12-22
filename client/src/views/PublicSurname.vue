<template>
  <div>
    <div class="crumb"><router-link to="/">首页</router-link><span class="sep">›</span>姓氏</div>
    <div class="page-head"><h1>{{ surnameName }} · 谱书</h1><p>该姓下已公开的谱书</p></div>
    <div v-if="loading" class="muted">加载中…</div>
    <div v-else class="card pad">
      <router-link v-for="g in items" :key="g.id" :to="'/view/genealogy/' + g.id" class="book-item">
        <div class="book-cover">
          <span class="bc-name">{{ bookLabel(g).name }}</span>
          <span class="bc-sub">{{ bookLabel(g).sub }}</span>
        </div>
        <div class="book-main">
          <h3>{{ g.name }}</h3>
          <p>{{ g.branch || '未分房支' }} · {{ g.place || '未填地域' }}</p>
          <div class="book-meta"><span>第 {{ g.version_no }} 版</span><span>{{ g.era || '年代未填' }}</span></div>
        </div>
      </router-link>
      <p v-if="!items.length" class="muted empty-state">该姓暂无公开谱书。</p>
    </div>
    <section v-if="relatedLinks.length" class="card pad" style="margin-top: 18px">
      <h2 class="section-title">{{ surnameName }}相关网站</h2>
      <div class="links-grid">
        <a
          v-for="item in relatedLinks"
          :key="item.url"
          class="link-card"
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span class="link-seal">{{ item.surname }}</span>
          <span class="link-body">
            <b>{{ item.name }}</b>
            <small>{{ item.desc }}</small>
            <em>{{ item.url.replace(/^https?:\/\//, '') }}</em>
          </span>
        </a>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { publicApi } from '../api/index.js';
import { bookLabel } from '../utils/bookLabel.js';
import { linksForSurname } from '../data/genealogyLinks.js';

const route = useRoute();
const items = ref([]);
const loading = ref(true);
const sid = computed(() => route.params.id);
const surnameName = ref('');
const relatedLinks = computed(() => linksForSurname(surnameName.value));

onMounted(async () => {
  try {
    const [s, g] = await Promise.all([
      publicApi.surnames(),
      publicApi.genealogies({ surname: sid.value }),
    ]);
    const hit = (s.surnames || []).find((x) => x.id === sid.value);
    surnameName.value = hit ? hit.name + '氏' : sid.value;
    items.value = g.genealogies || [];
  } finally {
    loading.value = false;
  }
});
</script>
