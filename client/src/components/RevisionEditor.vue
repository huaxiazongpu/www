<template>
  <div class="media-editor revision-editor hall-manage-section">
    <div class="media-editor-head">
      <h3>{{ editing < 0 ? '修谱记录与档案' : '修改这一修' }}</h3>
      <button v-if="editing < 0" type="button" class="btn ghost btn-sm" @click="add">添加一修</button>
      <button v-else type="button" class="btn ghost btn-sm" @click="closeEdit">返回列表</button>
    </div>
    <p v-if="editing < 0" class="hint">按公开页的样子列出历次修谱。点一修再改年份、说明和分册 PDF。说明可以排版并插入图片。</p>

    <ol v-if="editing < 0 && modelValue.length" class="hall-timeline hall-manage-list">
      <li v-for="(item, i) in modelValue" :key="i" role="button" tabindex="0" @click="openEdit(i)" @keydown.enter.prevent="openEdit(i)">
        <span class="hall-year">{{ item.year || item.edition || '—' }}</span>
        <div>
          <b>{{ item.edition || ('第 ' + (i + 1) + ' 条') }}<template v-if="item.editor"> · {{ item.editor }}</template></b>
          <p>{{ richExcerpt(item.note) || '点击修改' }}</p>
          <img v-if="firstRichImage(item.note)" class="hall-manage-thumb" :src="firstRichImage(item.note)" alt="" />
          <p v-if="filesOf(item).filter((file) => file.pdf).length" class="hall-manage-pdf-count">
            {{ filesOf(item).filter((file) => file.pdf).length }} 册谱书
          </p>
        </div>
      </li>
    </ol>
    <p v-else-if="editing < 0" class="muted">还没有修谱记录。可以先记下初修、续修，再把旧谱分册 PDF 传上来。</p>

    <article v-else-if="current" class="revision-card">
      <header class="revision-card-head">
        <strong>{{ current.edition || '新的一修' }}</strong>
      </header>

      <div class="revision-fields">
        <div class="field">
          <label>第几修 *</label>
          <input :value="current.edition" placeholder="如 三修、整理本" @input="patch(editing, 'edition', $event.target.value)" />
        </div>
        <div class="field">
          <label>年份</label>
          <input :value="current.year" placeholder="如 1875" @input="patch(editing, 'year', $event.target.value)" />
        </div>
        <div class="field">
          <label>主修人</label>
          <input :value="current.editor" placeholder="如 何廷芳" @input="patch(editing, 'editor', $event.target.value)" />
        </div>
      </div>

      <div class="field">
        <label>说明</label>
        <RichTextEditor
          :model-value="current.note"
          :surname="surname"
          placeholder="写下这一修补了什么，可以加粗、分标题，也可以插入谱页或祠堂照片。"
          @update:model-value="patch(editing, 'note', $event)"
        />
      </div>

      <div class="revision-pdf">
        <div class="revision-pdf-label">谱书 PDF（可多册）</div>
        <div v-if="filesOf(current).length" class="revision-pdf-list">
          <div v-for="(file, j) in filesOf(current)" :key="j" class="revision-pdf-item">
            <div class="revision-pdf-file">
              <span class="pdf-mark">PDF</span>
              <input
                class="revision-pdf-title"
                :value="file.title"
                placeholder="分册名，如 卷一"
                @input="patchFile(editing, j, 'title', $event.target.value)"
              />
              <div class="revision-pdf-info">
                <b>{{ file.filename || (file.pdf ? '已存档谱书' : '尚未上传') }}</b>
                <a v-if="file.pdf" class="inline-link" :href="file.pdf" target="_blank" rel="noopener">打开</a>
              </div>
              <label class="btn ghost btn-sm revision-pdf-btn">
                {{ uploading === keyOf(editing, j) ? '上传中…' : (file.pdf ? '更换' : '上传') }}
                <input type="file" accept="application/pdf,.pdf" :disabled="!!uploading" @change="onReplace(editing, j, $event)" />
              </label>
              <button type="button" class="btn ghost btn-sm" @click="removeFile(editing, j)">去掉</button>
            </div>
            <details class="revision-pdf-url" :open="!file.pdf">
              <summary>或填写网上地址</summary>
              <input :value="file.pdf" placeholder="https://… 或 /uploads/何/…" @input="patchFile(editing, j, 'pdf', $event.target.value)" />
            </details>
          </div>
        </div>
        <div class="revision-pdf-empty">
          <label class="btn ghost btn-sm revision-pdf-btn">
            {{ uploading === keyOf(editing, 'add') ? '上传中…' : '上传 PDF' }}
            <input type="file" accept="application/pdf,.pdf" multiple :disabled="!!uploading" @change="onFiles(editing, $event)" />
          </label>
          <button type="button" class="btn ghost btn-sm" @click="addUrl(editing)">添加网上地址</button>
          <span class="hint">可一次选多本。每本不超过 80MB，上传后按姓存档。</span>
        </div>
      </div>
      <div class="hall-manage-edit-actions">
        <button type="button" class="btn btn-sm" @click="closeEdit">完成</button>
        <button type="button" class="btn ghost btn-sm" @click="remove(editing)">去掉这一修</button>
      </div>
    </article>

    <p v-if="error" class="alert">{{ error }}</p>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { uploadApi } from '../api/index.js';
import { emptyRevisionFile, revisionFiles } from '../utils/media.js';
import RichTextEditor from './RichTextEditor.vue';
import { firstRichImage, richExcerpt, toRichHtml } from '../utils/richtext.js';

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  surname: { type: String, default: '' },
});
const emit = defineEmits(['update:modelValue']);
const error = ref('');
const uploading = ref('');
const editing = ref(-1);
const current = computed(() => (editing.value >= 0 ? props.modelValue[editing.value] : null));

watch(() => props.modelValue.length, (len) => {
  if (editing.value >= len) editing.value = -1;
});

function emptyRevision() {
  return { edition: '', year: '', editor: '', note: '', files: [] };
}

function filesOf(item) {
  return revisionFiles(item);
}

function keyOf(i, j) {
  return i + ':' + j;
}

function clone() {
  return (props.modelValue || []).map((item) => ({
    ...emptyRevision(),
    ...item,
    note: toRichHtml(item.note),
    files: filesOf(item).map((file) => ({ ...emptyRevisionFile(), ...file })),
  }));
}

function add() {
  const next = [...clone(), emptyRevision()];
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

function patchFile(i, j, key, value) {
  const next = clone();
  const files = next[i].files.slice();
  files[j] = { ...files[j], [key]: value };
  next[i] = { ...next[i], files };
  emit('update:modelValue', next);
}

function removeFile(i, j) {
  const next = clone();
  const files = next[i].files.slice();
  files.splice(j, 1);
  next[i] = { ...next[i], files };
  emit('update:modelValue', next);
}

function addUrl(i) {
  const next = clone();
  next[i] = { ...next[i], files: [...next[i].files, emptyRevisionFile()] };
  emit('update:modelValue', next);
}

function titleFromName(name) {
  return String(name || '').replace(/\.pdf$/i, '').slice(0, 80);
}

function ensureSurname() {
  if (props.surname) return true;
  error.value = '请先填写祠堂名称，上传的谱书会按姓存放';
  return false;
}

async function onFiles(i, ev) {
  const picked = [...(ev.target.files || [])];
  ev.target.value = '';
  if (!picked.length) return;
  error.value = '';
  if (!ensureSurname()) return;
  const next = clone();
  if (next[i].files.length + picked.length > 20) {
    error.value = '每一修最多存 20 册谱书 PDF';
    return;
  }
  uploading.value = keyOf(i, 'add');
  try {
    for (const file of picked) {
      const r = await uploadApi.file(file, props.surname);
      next[i].files.push({
        title: titleFromName(file.name || r.name),
        pdf: r.url,
        filename: file.name || r.name,
      });
    }
    emit('update:modelValue', next);
  } catch (err) {
    error.value = err.message;
  } finally {
    uploading.value = '';
  }
}

async function onReplace(i, j, ev) {
  const file = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  error.value = '';
  if (!ensureSurname()) return;
  uploading.value = keyOf(i, j);
  try {
    const r = await uploadApi.file(file, props.surname);
    const next = clone();
    const prev = next[i].files[j] || emptyRevisionFile();
    next[i].files[j] = {
      title: prev.title || titleFromName(file.name || r.name),
      pdf: r.url,
      filename: file.name || r.name,
    };
    emit('update:modelValue', next);
  } catch (err) {
    error.value = err.message;
  } finally {
    uploading.value = '';
  }
}
</script>
