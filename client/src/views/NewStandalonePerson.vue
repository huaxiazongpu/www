<template>
  <div class="auth-wrap" style="max-width: 760px">
    <div class="auth-card">
      <h1>添加人物</h1>
      <p class="sub">每个人是一份独立档案。可以写自己，也可以代写祖先或族人。谱书可以先不选，以后再挂进去。</p>
      <div v-if="error" class="alert">{{ error }}</div>
      <form @submit.prevent="submit">
        <div class="form-grid">
          <div class="field">
            <label>这份档案写的是谁</label>
            <select v-model="form.kind">
              <option value="self">本人</option>
              <option value="ancestor">祖先</option>
              <option value="relative">其他族人</option>
            </select>
          </div>
          <PersonNameFields
            v-model:surname="form.surname"
            v-model:given-name="form.given_name"
            hint="姓和名分开填写。挂进谱书后，谱里按名显示。"
          />
          <div class="field"><label>字/号</label><input v-model="form.aliasText" placeholder="多个用逗号隔开" /></div>
          <div class="field"><label>性别</label><select v-model="form.gender"><option value="male">男</option><option value="female">女</option><option value="unknown">未填</option></select></div>
          <div class="field"><label>行第</label><input v-model="form.rank" placeholder="如 行一" /></div>
          <div class="field"><label>出生年</label><input v-model.number="form.birth_year" type="number" /></div>
          <div class="field"><label>卒年</label><input v-model.number="form.death_year" type="number" /></div>
          <div class="field"><label>籍贯</label><input v-model="form.native_place" /></div>
          <div class="field"><label>配氏</label><input v-model="form.spouse" placeholder="如 配张氏" /></div>
        </div>
        <div class="field">
          <label>挂进谱书（选填）</label>
          <select v-model="form.genealogy_id">
            <option value="">先独立建档，以后再挂</option>
            <option v-for="g in genealogies" :key="g.id" :value="g.id">{{ g.name }}</option>
          </select>
        </div>
        <div class="field"><label>生平</label><textarea v-model="form.bio" rows="4"></textarea></div>
        <div class="field"><label>自传 · 自述</label><textarea v-model="form.memoir" rows="4" placeholder="第一人称自述，可后补"></textarea></div>
        <MediaEditor v-model="photos" kind="photo" title="人物照片" add-label="添加照片" hint="照片地址、标题和说明都可以手写，也可以从本机上传。上传后按姓存进 uploads 目录。" :surname="surname" />
        <MediaEditor v-model="videos" kind="video" title="人物影像" add-label="添加视频" hint="视频地址、封面、标题和说明都可以手写，也可以从本机上传。上传后按姓存进 uploads 目录。" :surname="surname" />
        <button class="btn" type="submit" :disabled="busy">{{ busy ? '保存中…' : '保存人物' }}</button>
        <router-link to="/people" class="btn ghost">取消</router-link>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { personApi, genealogyApi } from '../api/index.js';
import { notify } from '../store.js';
import MediaEditor from '../components/MediaEditor.vue';
import { filledMedia } from '../utils/media.js';
import PersonNameFields from '../components/PersonNameFields.vue';

const router = useRouter();
const genealogies = ref([]);
const photos = ref([]);
const videos = ref([]);
const surname = computed(() => form.surname);
const form = reactive({
  kind: 'ancestor',
  surname: '', given_name: '', aliasText: '', gender: 'male', rank: '',
  birth_year: null, death_year: null, native_place: '', spouse: '', bio: '', memoir: '',
  genealogy_id: '',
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
  if (!form.surname.trim() || !form.given_name.trim()) {
    error.value = '请分别填写姓和名。';
    return;
  }
  busy.value = true;
  try {
    const payload = {
      kind: form.kind,
      surname: form.surname.trim(),
      given_name: form.given_name.trim(),
      gender: form.gender,
      alias: form.aliasText.split(/[,，、]/).map((s) => s.trim()).filter(Boolean),
      bio: form.bio,
      memoir: form.memoir,
    };
    ['rank', 'native_place', 'spouse'].forEach((k) => { if (form[k]) payload[k] = form[k]; });
    if (form.birth_year !== null && form.birth_year !== '') payload.birth_year = Number(form.birth_year);
    if (form.death_year !== null && form.death_year !== '') payload.death_year = Number(form.death_year);
    if (form.genealogy_id) payload.genealogy_id = form.genealogy_id;
    payload.media = [...filledMedia(photos.value, 'photo'), ...filledMedia(videos.value, 'video')];
    const r = await personApi.create(payload);
    notify('人物「' + payload.surname + payload.given_name + '」已建档');
    router.push('/persons/' + r.person.id);
  } catch (err) {
    error.value = err.message;
  } finally {
    busy.value = false;
  }
}
</script>
