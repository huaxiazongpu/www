<template>
  <div v-if="loading" class="muted">加载中…</div>
  <div v-else-if="error && !hall" class="alert">{{ error }}</div>
  <div v-else class="hall-manage-page">
    <div class="page-head">
      <div>
        <router-link to="/halls" class="back">← 我的祠堂</router-link>
        <h1>编辑祠堂 · {{ hall.name }}</h1>
        <p>左侧按内容分开管理。平时按公开页展示，点一条再改。保存后仍是当前状态，点发布才会公开。</p>
      </div>
      <div class="head-actions">
        <button class="btn" :disabled="busy" @click="save">{{ busy ? '保存中…' : '保存修改' }}</button>
        <button class="btn ghost" @click="publish">{{ hall.status === 'published' ? '更新到前台' : '发布祠堂' }}</button>
        <router-link v-if="hall.status === 'published'" :to="'/view/hall/' + hall.id" class="btn ghost">看公开页</router-link>
      </div>
    </div>
    <div v-if="message" class="alert">{{ message }}</div>
    <HallForm :form="form" :genealogies="genealogies" @submit="save">
      <button class="btn" type="submit" :disabled="busy">{{ busy ? '保存中…' : '保存修改' }}</button>
    </HallForm>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { hallApi, genealogyApi } from '../api/index.js';
import { notify, askConfirm } from '../store.js';
import { filledMedia, filledRevisions, normalizeRevision } from '../utils/media.js';
import { hasRichContent, toRichHtml } from '../utils/richtext.js';
import HallForm from '../components/HallForm.vue';

const route = useRoute();
const hid = route.params.id;
const hall = ref(null);
const genealogies = ref([]);
const loading = ref(true);
const busy = ref(false);
const error = ref('');
const message = ref('');
const form = reactive({
  name: '', hall_name: '', place: '', founded: '', intro: '', genealogy_id: '',
  photos: [], videos: [], events: [], news: [], revisions: [],
});

function fill(h) {
  hall.value = h;
  Object.assign(form, {
    name: h.name || '',
    hall_name: h.hall_name || '',
    place: h.place || '',
    founded: h.founded || '',
    intro: h.intro || '',
    genealogy_id: h.genealogy_id || '',
    photos: (h.photos || []).map((p) => ({ ...p })),
    videos: (h.videos || []).map((v) => ({ ...v })),
    events: (h.events || []).map((e) => ({ ...e, detail: toRichHtml(e.detail) })),
    news: (h.news || []).map((n) => ({ ...n, summary: toRichHtml(n.summary) })),
    revisions: (h.revisions || []).map((r) => normalizeRevision(r)),
  });
}

onMounted(async () => {
  try {
    const [hr, gr] = await Promise.all([hallApi.get(hid), genealogyApi.list()]);
    fill(hr.hall);
    genealogies.value = gr.genealogies || [];
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});

function payload() {
  return {
    name: form.name,
    hall_name: form.hall_name,
    place: form.place,
    founded: form.founded,
    intro: form.intro,
    genealogy_id: form.genealogy_id,
    photos: filledMedia(form.photos, 'photo'),
    videos: filledMedia(form.videos, 'video'),
    events: form.events.filter((e) => e.year || e.title || hasRichContent(e.detail)),
    news: form.news.filter((n) => n.date || n.title || hasRichContent(n.summary)),
    revisions: filledRevisions(form.revisions),
  };
}

async function save() {
  message.value = '';
  busy.value = true;
  try {
    const r = await hallApi.update(hid, payload());
    fill(r.hall);
    message.value = '已保存';
    notify('祠堂已保存');
  } catch (err) {
    message.value = err.message;
  } finally {
    busy.value = false;
  }
}

async function publish() {
  const ask = hall.value.status === 'published'
    ? '把当前填写的祠堂内容更新到前台，确定吗？'
    : '发布后这座祠堂会公开，确定吗？';
  if (!await askConfirm(ask)) return;
  try {
    await hallApi.update(hid, payload());
    const r = await hallApi.publish(hid);
    fill(r.hall);
    notify('祠堂已公开，可在前台查看');
  } catch (err) {
    notify('发布失败：' + err.message, 'error');
  }
}
</script>
