<template>
  <div class="person-picker">
    <div class="picker-tabs">
      <button type="button" class="tab" :class="{ active: mode === 'list' }" @click="mode = 'list'">从列表选</button>
      <button type="button" class="tab" :class="{ active: mode === 'search' }" @click="mode = 'search'">按姓名 / PID 查找</button>
    </div>

    <div v-if="mode === 'list'" class="picker-row">
      <select :value="modelValue" @change="pickFromSelect">
        <option value="">{{ emptyLabel }}</option>
        <option v-for="p in persons" :key="p.id" :value="p.id">{{ label(p) }}（{{ p.id }}）</option>
      </select>
    </div>

    <div v-else class="picker-search">
      <div class="picker-row">
        <input v-model="query" placeholder="输入姓名、字号，或粘贴 PID（支持后几位）" @keyup.enter="doSearch" />
        <button type="button" class="btn" @click="doSearch" :disabled="searching">{{ searching ? '查找中…' : '查找' }}</button>
        <button v-if="query" type="button" class="btn ghost" @click="clearQuery">清空</button>
      </div>
      <p class="picker-hint">{{ genealogyId ? '只查这部谱里的人。别的谱的 PID 不能用来挂父子关系。' : '可按姓名或 PID 查找已建档的人物。' }}</p>
      <p v-if="searchMessage" class="picker-hint strong">{{ searchMessage }}</p>
      <ul v-if="visibleResults.length" class="picker-results">
        <li v-for="p in visibleResults" :key="p.id" :class="{ selected: p.id === modelValue }" @click="choose(p)">
          <span class="pick-main">
            <strong>{{ label(p) }}</strong>
            <em v-if="p.alias && p.alias.length">（{{ p.alias.join('、') }}）</em>
            <code>{{ p.id }}</code>
          </span>
          <span class="pick-meta">{{ meta(p) }}</span>
          <span class="pick-state">{{ p.id === modelValue ? '已选' : '选中' }}</span>
        </li>
      </ul>
      <p v-else-if="searched" class="muted">没找到可选的人，换个姓名或 PID 片段再试。</p>
      <p v-if="chosen" class="chosen">已选：{{ label(chosen) }}（{{ chosen.id }}）</p>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { genealogyApi } from '../api/index.js';
import { clanName, fullName } from '../utils/personName.js';
import { notify } from '../store.js';

const props = defineProps({
  modelValue: { type: String, default: '' },
  persons: { type: Array, default: () => [] },
  genealogyId: { type: String, default: '' },
  emptyLabel: { type: String, default: '选择人物' },
});
const emit = defineEmits(['update:modelValue']);

const mode = ref('list');
const query = ref('');
const results = ref([]);
const searched = ref(false);
const searching = ref(false);
const searchMessage = ref('');

const allowedIds = computed(() => new Set(props.persons.map((p) => p.id)));
const visibleResults = computed(() => results.value.filter((p) => allowedIds.value.has(p.id)));
const chosen = computed(() => {
  const id = props.modelValue;
  if (!id) return null;
  return props.persons.find((p) => p.id === id)
    || results.value.find((p) => p.id === id)
    || null;
});

function label(p) {
  return clanName(p, !!props.genealogyId);
}

function meta(p) {
  return [p.rank, p.years, p.native_place, p.branch].filter(Boolean).join(' · ');
}

function pickFromSelect(e) {
  emit('update:modelValue', e.target.value);
}

function choose(p) {
  emit('update:modelValue', p.id);
  searchMessage.value = '';
}

async function doSearch() {
  const q = query.value.trim();
  results.value = [];
  searched.value = true;
  searchMessage.value = '';
  if (!q) {
    searchMessage.value = '先输入姓名或粘贴 PID。';
    return;
  }
  searching.value = true;
  try {
    if (props.genealogyId) {
      const r = await genealogyApi.searchPersons(props.genealogyId, q);
      results.value = r.persons || [];
    } else {
      const key = q.toLowerCase();
      results.value = props.persons.filter((p) => {
        const blob = [p.id, p.name, p.surname, p.given_name, fullName(p), ...(p.alias || [])].join(' ').toLowerCase();
        return blob.includes(key);
      });
    }
    if (results.value.length && !visibleResults.value.length) {
      searchMessage.value = '找到了这个人，但不能在这里选：会形成父子环或关系重复。';
    }
  } catch (err) {
    notify('查找失败：' + err.message, 'error');
  } finally {
    searching.value = false;
  }
}

function clearQuery() {
  query.value = '';
  results.value = [];
  searched.value = false;
  searchMessage.value = '';
}
</script>

<style scoped>
.person-picker { border: 1px solid var(--line); border-radius: 6px; padding: 10px; background: #fff; }
.picker-tabs { display: flex; gap: 8px; margin-bottom: 10px; }
.tab { border: 1px solid var(--line); background: #fff; color: var(--ink-soft); border-radius: 4px; padding: 5px 10px; font-size: 12px; cursor: pointer; }
.tab.active { border-color: var(--accent, #9b2c2c); color: var(--accent, #9b2c2c); background: #fdf5f5; }
.picker-row { display: flex; flex-wrap: wrap; gap: 8px; }
.picker-row select, .picker-row input { flex: 1; min-width: 200px; padding: 9px 11px; border: 1px solid var(--line); border-radius: 5px; background: #fff; color: var(--ink); }
.picker-hint { margin: 8px 0; font-size: 12px; color: var(--ink-soft); }
.picker-hint.strong { color: #9b2c2c; }
.picker-results { list-style: none; padding: 0; margin: 8px 0 0; border: 1px solid var(--line); border-radius: 5px; max-height: 230px; overflow-y: auto; }
.picker-results li { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-bottom: 1px solid var(--line); cursor: pointer; font-size: 13px; }
.picker-results li:last-child { border-bottom: 0; }
.picker-results li:hover { background: #faf7f7; }
.picker-results li.selected { background: #fdf5f5; }
.pick-main { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; flex: 1; min-width: 0; }
.pick-main em { color: var(--ink-soft); font-style: normal; font-size: 12px; }
.pick-main code { font-size: 11px; color: var(--ink-soft); overflow-wrap: anywhere; }
.pick-meta { color: var(--ink-soft); font-size: 12px; flex-shrink: 0; }
.pick-state { color: var(--accent, #9b2c2c); font-size: 12px; flex-shrink: 0; }
.chosen { margin: 8px 0 0; font-size: 12px; color: var(--ink-soft); }
</style>
