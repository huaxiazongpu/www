<template>
  <div class="rich-editor">
    <div class="rich-toolbar" @mousedown.prevent>
      <button type="button" title="加粗" @click="cmd('bold')"><b>B</b></button>
      <button type="button" title="斜体" @click="cmd('italic')"><i>I</i></button>
      <button type="button" title="下划线" @click="cmd('underline')"><u>U</u></button>
      <span class="rich-split"></span>
      <button type="button" title="小标题" @click="cmd('formatBlock', 'h3')">标题</button>
      <button type="button" title="正文" @click="cmd('formatBlock', 'p')">正文</button>
      <button type="button" title="引用" @click="cmd('formatBlock', 'blockquote')">引用</button>
      <span class="rich-split"></span>
      <button type="button" title="列表" @click="cmd('insertUnorderedList')">列表</button>
      <button type="button" title="编号" @click="cmd('insertOrderedList')">编号</button>
      <span class="rich-split"></span>
      <button type="button" title="左对齐" @click="cmd('justifyLeft')">左</button>
      <button type="button" title="居中" @click="cmd('justifyCenter')">中</button>
      <span class="rich-split"></span>
      <button
        v-for="color in colors"
        :key="color.value"
        type="button"
        class="rich-color"
        :title="color.label"
        :style="{ background: color.value }"
        @click="cmd('foreColor', color.value)"
      ></button>
      <span class="rich-split"></span>
      <button type="button" title="插入链接" @click="addLink">链接</button>
      <button type="button" title="上传图片" :disabled="uploading" @click="pickImage">
        {{ uploading ? '上传中…' : '图片' }}
      </button>
      <button type="button" title="清除格式" @click="cmd('removeFormat')">清除</button>
      <input
        ref="fileInput"
        class="rich-file"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        @change="onFile"
      />
    </div>
    <div
      ref="body"
      class="rich-body"
      contenteditable="true"
      :data-placeholder="placeholder"
      @input="emitHtml"
      @blur="onBlur"
      @paste="onPaste"
    ></div>
    <p v-if="error" class="alert">{{ error }}</p>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue';
import { uploadApi } from '../api/index.js';
import { isSafeMediaSrc, sanitizeRichHtml, toRichHtml } from '../utils/richtext.js';

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '可以写正文，也能插入图片、标题和列表。' },
  surname: { type: String, default: '' },
});
const emit = defineEmits(['update:modelValue']);

const body = ref(null);
const fileInput = ref(null);
const uploading = ref(false);
const error = ref('');
const colors = [
  { label: '墨色', value: '#2c2620' },
  { label: '朱红', value: '#9c3b2c' },
  { label: '金色', value: '#b18b4e' },
  { label: '青色', value: '#3d6b58' },
];

function currentHtml() {
  return body.value ? body.value.innerHTML : '';
}

function setHtml(html) {
  if (!body.value) return;
  const next = toRichHtml(html);
  if (body.value.innerHTML !== next) body.value.innerHTML = next;
}

function emitHtml() {
  emit('update:modelValue', currentHtml());
}

function onBlur() {
  const clean = sanitizeRichHtml(currentHtml());
  setHtml(clean);
  emit('update:modelValue', currentHtml());
}

function focusBody() {
  body.value?.focus();
}

function cmd(name, value) {
  focusBody();
  document.execCommand(name, false, value);
  emitHtml();
}

function addLink() {
  const href = window.prompt('请填写链接地址，例如 https://…');
  if (!href) return;
  const url = href.trim();
  if (!/^https?:\/\//i.test(url) && !(url.startsWith('/') && !url.startsWith('//'))) {
    error.value = '链接只能填 http(s) 地址或本站路径';
    return;
  }
  error.value = '';
  cmd('createLink', url);
}

function pickImage() {
  error.value = '';
  if (!props.surname) {
    error.value = '请先填写祠堂名称，图片会按姓存放';
    return;
  }
  fileInput.value?.click();
}

async function insertUploaded(file) {
  if (!file) return;
  if (!props.surname) {
    error.value = '请先填写祠堂名称，图片会按姓存放';
    return;
  }
  uploading.value = true;
  error.value = '';
  try {
    const r = await uploadApi.file(file, props.surname);
    if (!isSafeMediaSrc(r.url)) throw new Error('图片地址无效');
    focusBody();
    const alt = String(file.name || '配图').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '');
    const src = String(r.url || '').replace(/"/g, '');
    document.execCommand('insertHTML', false, `<img src="${src}" alt="${alt}">`);
    emitHtml();
  } catch (err) {
    error.value = err.message;
  } finally {
    uploading.value = false;
  }
}

async function onFile(ev) {
  const file = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  await insertUploaded(file);
}

async function onPaste(ev) {
  const files = [...(ev.clipboardData?.files || [])].filter((file) => file.type.startsWith('image/'));
  if (files.length) {
    ev.preventDefault();
    await insertUploaded(files[0]);
    return;
  }
  const html = ev.clipboardData?.getData('text/html');
  const text = ev.clipboardData?.getData('text/plain') || '';
  ev.preventDefault();
  if (html) document.execCommand('insertHTML', false, sanitizeRichHtml(html));
  else document.execCommand('insertText', false, text);
  emitHtml();
}

onMounted(() => setHtml(props.modelValue));

watch(() => props.modelValue, (value) => {
  if (!body.value) return;
  if (document.activeElement === body.value) return;
  setHtml(value);
});

watch(() => props.surname, () => {
  error.value = '';
});

defineExpose({
  focus: () => nextTick(focusBody),
});
</script>
