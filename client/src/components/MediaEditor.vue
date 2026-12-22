<template>
  <div class="media-editor">
    <div class="media-editor-head">
      <h3>{{ title }}</h3>
      <button type="button" class="btn ghost btn-sm" @click="add">{{ addLabel }}</button>
    </div>
    <p class="hint">{{ hint }}</p>
    <div v-if="!modelValue.length" class="muted">还没有条目。可以填写网上地址，也可以从本机选文件上传。</div>
    <div v-for="(item, i) in modelValue" :key="i" class="media-row">
      <div class="media-preview">
        <img v-if="kind === 'photo' && item.src" :src="item.src" :alt="item.title || '照片'" />
        <video v-else-if="kind === 'video' && item.src" :src="item.src" :poster="item.poster" controls preload="none"></video>
        <span v-else class="muted">预览</span>
      </div>
      <div class="media-fields">
        <div class="field">
          <label>{{ kind === 'photo' ? '图片地址' : '视频地址' }}</label>
          <input :value="item.src" :placeholder="kind === 'photo' ? 'https://… 或 /uploads/何/portrait.png' : 'https://… 或 /uploads/何/family-story.mp4'" @input="patch(i, 'src', $event.target.value)" />
        </div>
        <div class="field">
          <label>或从本机选择</label>
          <input type="file" :accept="kind === 'photo' ? 'image/jpeg,image/png,image/webp,image/gif' : 'video/mp4,video/webm'" @change="onFile(i, $event)" />
        </div>
        <div class="form-grid">
          <div class="field"><label>标题</label><input :value="item.title" @input="patch(i, 'title', $event.target.value)" /></div>
          <div class="field"><label>说明</label><input :value="item.note" @input="patch(i, 'note', $event.target.value)" /></div>
        </div>
        <div v-if="kind === 'video'" class="field">
          <label>封面图地址（选填）</label>
          <input :value="item.poster" placeholder="https://… 或 /uploads/何/…" @input="patch(i, 'poster', $event.target.value)" />
        </div>
        <button type="button" class="btn ghost btn-sm" @click="remove(i)">去掉这一条</button>
      </div>
    </div>
    <p v-if="error" class="alert">{{ error }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { uploadApi } from '../api/index.js';
import { emptyMedia } from '../utils/media.js';

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  kind: { type: String, default: 'photo' },
  title: { type: String, default: '照片' },
  addLabel: { type: String, default: '添加照片' },
  hint: { type: String, default: '地址可以手写。本机文件上传后会按姓存进 uploads 目录，并自动填上地址。' },
  surname: { type: String, default: '' },
});
const emit = defineEmits(['update:modelValue']);
const error = ref('');

function clone() {
  return (props.modelValue || []).map((item) => ({ ...item }));
}

function add() {
  emit('update:modelValue', [...clone(), emptyMedia(props.kind)]);
}

function remove(i) {
  const next = clone();
  next.splice(i, 1);
  emit('update:modelValue', next);
}

function patch(i, key, value) {
  const next = clone();
  next[i] = { ...next[i], [key]: value, type: props.kind };
  emit('update:modelValue', next);
}

async function onFile(i, ev) {
  const file = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  error.value = '';
  if (!props.surname) {
    error.value = '请先填写姓名或祠堂名称，上传的图片会按姓存放';
    return;
  }
  try {
    const r = await uploadApi.file(file, props.surname);
    patch(i, 'src', r.url);
  } catch (err) {
    error.value = err.message;
  }
}
</script>
