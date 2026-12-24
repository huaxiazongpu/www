<template>
  <div class="media-editor hall-manage-section">
    <div class="media-editor-head">
      <h3>{{ editing < 0 ? title : (kind === 'photo' ? '修改照片' : '修改影像') }}</h3>
      <button v-if="editing < 0" type="button" class="btn ghost btn-sm" @click="add">{{ addLabel }}</button>
      <button v-else type="button" class="btn ghost btn-sm" @click="closeEdit">返回列表</button>
    </div>
    <p v-if="editing < 0" class="hint">{{ hint }} 平时按展示排列，点一条再改。</p>

    <template v-if="editing < 0">
      <div v-if="!modelValue.length" class="muted">还没有条目。可以添加后上传，或填写网上地址。</div>
      <div v-else class="hall-photo-grid hall-manage-photos">
        <figure
          v-for="(item, i) in modelValue"
          :key="i"
          class="hall-photo hall-manage-photo"
          role="button"
          tabindex="0"
          @click="openEdit(i)"
          @keydown.enter.prevent="openEdit(i)"
        >
          <img v-if="kind === 'photo' && item.src" :src="item.src" :alt="item.title || '照片'" />
          <video v-else-if="kind === 'video' && item.src" :src="item.src" :poster="item.poster" preload="none"></video>
          <div v-else class="hall-manage-photo-empty">尚未上传</div>
          <figcaption>
            <b>{{ item.title || (kind === 'photo' ? '未命名照片' : '未命名影像') }}</b>
            <span>{{ item.note || '点击修改' }}</span>
          </figcaption>
        </figure>
      </div>
    </template>

    <div v-else-if="current" class="hall-manage-edit">
      <div class="media-preview hall-manage-preview">
        <img v-if="kind === 'photo' && current.src" :src="current.src" :alt="current.title || '照片'" />
        <video v-else-if="kind === 'video' && current.src" :src="current.src" :poster="current.poster" controls preload="none"></video>
        <span v-else class="muted">预览</span>
      </div>
      <div class="field">
        <label>{{ kind === 'photo' ? '图片地址' : '视频地址' }}</label>
        <input :value="current.src" :placeholder="kind === 'photo' ? 'https://… 或 /uploads/何/portrait.png' : 'https://… 或 /uploads/何/family-story.mp4'" @input="patch(editing, 'src', $event.target.value)" />
      </div>
      <div class="field">
        <label>或从本机选择</label>
        <input type="file" :accept="kind === 'photo' ? 'image/jpeg,image/png,image/webp,image/gif' : 'video/mp4,video/webm'" @change="onFile(editing, $event)" />
      </div>
      <div class="form-grid">
        <div class="field"><label>标题</label><input :value="current.title" @input="patch(editing, 'title', $event.target.value)" /></div>
        <div class="field"><label>说明</label><input :value="current.note" @input="patch(editing, 'note', $event.target.value)" /></div>
      </div>
      <div v-if="kind === 'video'" class="field">
        <label>封面图地址（选填）</label>
        <input :value="current.poster" placeholder="https://… 或 /uploads/何/…" @input="patch(editing, 'poster', $event.target.value)" />
      </div>
      <div class="hall-manage-edit-actions">
        <button type="button" class="btn btn-sm" @click="closeEdit">完成</button>
        <button type="button" class="btn ghost btn-sm" @click="remove(editing)">去掉这一条</button>
      </div>
    </div>
    <p v-if="error" class="alert">{{ error }}</p>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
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
const editing = ref(-1);
const current = computed(() => (editing.value >= 0 ? props.modelValue[editing.value] : null));

watch(() => props.modelValue.length, (len) => {
  if (editing.value >= len) editing.value = -1;
});

function clone() {
  return (props.modelValue || []).map((item) => ({ ...item }));
}

function add() {
  const next = [...clone(), emptyMedia(props.kind)];
  emit('update:modelValue', next);
  editing.value = next.length - 1;
}

function openEdit(i) {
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
