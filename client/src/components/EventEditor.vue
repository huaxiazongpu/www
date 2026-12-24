<template>
  <div class="media-editor hall-manage-section">
    <div class="media-editor-head">
      <h3>{{ editing < 0 ? '大事记' : '修改大事记' }}</h3>
      <button v-if="editing < 0" type="button" class="btn ghost btn-sm" @click="add">添加一条</button>
      <button v-else type="button" class="btn ghost btn-sm" @click="closeEdit">返回列表</button>
    </div>
    <p v-if="editing < 0" class="hint">按年份排列，和公开页一样。点一条再改年份、标题和正文，正文可以排版并插入图片。</p>

    <ol v-if="editing < 0 && modelValue.length" class="hall-timeline hall-manage-list">
      <li v-for="(item, i) in modelValue" :key="i" role="button" tabindex="0" @click="openEdit(i)" @keydown.enter.prevent="openEdit(i)">
        <span class="hall-year">{{ item.year || '—' }}</span>
        <div>
          <b>{{ item.title || '未写标题' }}</b>
          <p>{{ richExcerpt(item.detail) || '点击修改' }}</p>
          <img v-if="firstRichImage(item.detail)" class="hall-manage-thumb" :src="firstRichImage(item.detail)" alt="" />
        </div>
      </li>
    </ol>
    <p v-else-if="editing < 0" class="muted">还没有大事记。</p>

    <div v-else-if="current" class="hall-manage-edit">
      <div class="form-grid">
        <div class="field"><label>年份</label><input :value="current.year" placeholder="如 1772" @input="patch(editing, 'year', $event.target.value)" /></div>
        <div class="field"><label>标题</label><input :value="current.title" @input="patch(editing, 'title', $event.target.value)" /></div>
      </div>
      <div class="field">
        <label>详情</label>
        <RichTextEditor
          :model-value="current.detail"
          :surname="surname"
          placeholder="写下这一年的经过，可以加粗、分标题，也可以插入祠堂或族人照片。"
          @update:model-value="patch(editing, 'detail', $event)"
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
  return (props.modelValue || []).map((item) => ({ ...item, detail: toRichHtml(item.detail) }));
}

function add() {
  const next = [...clone(), { year: '', title: '', detail: '' }];
  emit('update:modelValue', next);
  editing.value = next.length - 1;
}

function openEdit(i) {
  const next = clone();
  emit('update:modelValue', next);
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
