<template>
  <div class="media-editor hall-manage-section">
    <div class="media-editor-head">
      <h3>{{ editing < 0 ? '祠堂新闻' : '修改新闻' }}</h3>
      <button v-if="editing < 0" type="button" class="btn ghost btn-sm" @click="add">添加一条</button>
      <button v-else type="button" class="btn ghost btn-sm" @click="closeEdit">返回列表</button>
    </div>
    <p v-if="editing < 0" class="hint">按公开页的样子列出。点一条再改日期、标签、标题和正文，正文可以排版并插入图片。</p>

    <div v-if="editing < 0 && modelValue.length" class="hall-manage-list">
      <article v-for="(item, i) in modelValue" :key="i" class="hall-news hall-manage-news" role="button" tabindex="0" @click="openEdit(i)" @keydown.enter.prevent="openEdit(i)">
        <div class="hall-news-meta">
          <span v-if="item.tag" class="tag tag-red">{{ item.tag }}</span>
          <time>{{ item.date || '未写日期' }}</time>
        </div>
        <h3>{{ item.title || '未写标题' }}</h3>
        <p>{{ richExcerpt(item.summary) || '点击修改' }}</p>
        <img v-if="firstRichImage(item.summary)" class="hall-manage-thumb" :src="firstRichImage(item.summary)" alt="" />
      </article>
    </div>
    <p v-else-if="editing < 0" class="muted">还没有新闻。</p>

    <div v-else-if="current" class="hall-manage-edit">
      <div class="form-grid">
        <div class="field"><label>日期</label><input :value="current.date" placeholder="如 2026-12-10" @input="patch(editing, 'date', $event.target.value)" /></div>
        <div class="field"><label>标签</label><input :value="current.tag" placeholder="如 修谱" @input="patch(editing, 'tag', $event.target.value)" /></div>
      </div>
      <div class="field"><label>标题</label><input :value="current.title" @input="patch(editing, 'title', $event.target.value)" /></div>
      <div class="field">
        <label>正文</label>
        <RichTextEditor
          :model-value="current.summary"
          :surname="surname"
          placeholder="写下新闻正文，可以加粗、分标题，也可以插入照片。"
          @update:model-value="patch(editing, 'summary', $event)"
        />
      </div>
      <div class="hall-manage-edit-actions">
        <button type="button" class="btn btn-sm" @click="closeEdit">完成</button>
        <button type="button" class="btn ghost btn-sm" @click="remove(editing)">去掉这一条</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import RichTextEditor from './RichTextEditor.vue';
import { firstRichImage, richExcerpt, toRichHtml } from '../utils/richtext.js';

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  surname: { type: String, default: '' },
});
const emit = defineEmits(['update:modelValue']);
const editing = ref(-1);
const current = computed(() => (editing.value >= 0 ? props.modelValue[editing.value] : null));

watch(() => props.modelValue.length, (len) => {
  if (editing.value >= len) editing.value = -1;
});

function clone() {
  return (props.modelValue || []).map((item) => ({ ...item, summary: toRichHtml(item.summary) }));
}

function add() {
  const next = [...clone(), { date: '', tag: '', title: '', summary: '' }];
  emit('update:modelValue', next);
  editing.value = next.length - 1;
}

function openEdit(i) {
  emit('update:modelValue', clone());
  editing.value = i;
}

function closeEdit() {
  editing.value = -1;
}

function remove(i) {
  const next = clone();
  next.splice(i, 1);
  emit('update:modelValue', next);
  editing.value = -1;
}

function patch(i, key, value) {
  const next = clone();
  next[i] = { ...next[i], [key]: value };
  emit('update:modelValue', next);
}
</script>
