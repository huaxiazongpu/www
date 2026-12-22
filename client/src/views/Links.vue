<template>
  <div class="links-page">
    <section class="links-hero">
      <p class="links-kicker">族谱网站</p>
      <h1>寻根问谱，各有所宗</h1>
      <p>各地宗亲网、图书馆谱籍库和综合家谱平台，按门类收在这里。何氏排在姓氏类最前，点开即到原站。</p>
    </section>

    <section class="card pad links-toolbar">
      <input v-model.trim="q" type="search" placeholder="搜站名、姓氏或说明，例如：何氏宗族网" />
      <div class="links-cats">
        <button type="button" class="links-chip" :class="{ active: cat === 'all' }" @click="cat = 'all'">全部</button>
        <button
          v-for="c in LINK_CATEGORIES"
          :key="c.id"
          type="button"
          class="links-chip"
          :class="{ active: cat === c.id }"
          @click="cat = c.id"
        >{{ c.name }}</button>
      </div>
    </section>

    <section v-for="block in visibleBlocks" :key="block.id" class="card pad links-block">
      <h2 class="section-title">{{ block.name }} <span class="small">{{ block.desc }}</span></h2>

      <template v-if="block.id === 'clan'">
        <div v-for="group in clanGroups" :key="group.surname" class="links-surname">
          <h3>{{ group.surname }}氏</h3>
          <div class="links-grid">
            <a
              v-for="item in group.items"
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
                <em>{{ hostOf(item.url) }}</em>
              </span>
            </a>
          </div>
        </div>
      </template>

      <div v-else class="links-grid">
        <a
          v-for="item in block.items"
          :key="item.url"
          class="link-card"
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span class="link-seal">{{ item.surname || block.seal }}</span>
          <span class="link-body">
            <b>{{ item.name }}</b>
            <small>{{ item.desc }}</small>
            <em>{{ hostOf(item.url) }}</em>
          </span>
        </a>
      </div>
    </section>

    <p v-if="!visibleBlocks.length" class="muted empty-state">没有匹配的网站。</p>
    <p class="about-note links-note">外链均为第三方公开站点，内容与本站谱书相互独立。若某站改址或暂时无法打开，可从馆藏平台再查。</p>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { LINK_CATEGORIES, GENEALOGY_LINKS, clanSurnameGroups } from '../data/genealogyLinks.js';

const q = ref('');
const cat = ref('all');

const filtered = computed(() => {
  const word = q.value.toLowerCase();
  return GENEALOGY_LINKS.filter((item) => {
    if (cat.value !== 'all' && item.category !== cat.value) return false;
    if (!word) return true;
    const hay = [item.name, item.surname, item.desc, item.url].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(word);
  });
});

const visibleBlocks = computed(() => {
  return LINK_CATEGORIES
    .filter((c) => cat.value === 'all' || c.id === cat.value)
    .map((c) => ({
      ...c,
      seal: c.name.slice(0, 1),
      items: filtered.value.filter((item) => item.category === c.id),
    }))
    .filter((c) => c.items.length);
});

const clanGroups = computed(() => clanSurnameGroups(filtered.value.filter((item) => item.category === 'clan')));

function hostOf(url) {
  try { return new URL(url).host; } catch { return url; }
}
</script>
