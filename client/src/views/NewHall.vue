<template>
  <div class="auth-wrap" style="max-width: 760px">
    <div class="auth-card">
      <h1>新建祠堂</h1>
      <p class="sub">祠堂名称、堂号、说明、照片和影像都可以自己填写。默认存为草稿，发布后才会出现在公开祠堂页。</p>
      <div v-if="error" class="alert">{{ error }}</div>
      <HallForm :form="form" :genealogies="genealogies" @submit="submit">
        <button class="btn" type="submit" :disabled="busy">{{ busy ? '创建中…' : '创建祠堂' }}</button>
        <router-link to="/halls" class="btn ghost">取消</router-link>
      </HallForm>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { hallApi, genealogyApi } from '../api/index.js';
import { notify } from '../store.js';
import { filledMedia } from '../utils/media.js';
import HallForm from '../components/HallForm.vue';

const router = useRouter();
const genealogies = ref([]);
const form = reactive({
  name: '', hall_name: '', place: '', founded: '', intro: '', genealogy_id: '',
  photos: [], videos: [], events: [], news: [],
});
const busy = ref(false);
const error = ref('');

onMounted(async () => {
  try {
    genealogies.value = (await genealogyApi.list()).genealogies || [];
  } catch {
    genealogies.value = [];
  }
});

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    const payload = {
      name: form.name,
      hall_name: form.hall_name,
      place: form.place,
      founded: form.founded,
      intro: form.intro,
      genealogy_id: form.genealogy_id,
      photos: filledMedia(form.photos, 'photo'),
      videos: filledMedia(form.videos, 'video'),
      events: form.events.filter((e) => e.year || e.title || e.detail),
      news: form.news.filter((n) => n.date || n.title || n.summary),
    };
    const r = await hallApi.create(payload);
    notify('祠堂已创建，默认存为草稿');
    router.push('/halls/' + r.hall.id);
  } catch (err) {
    error.value = err.message;
  } finally {
    busy.value = false;
  }
}
</script>
