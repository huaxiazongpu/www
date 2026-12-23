<template>
  <div class="auth-wrap" style="max-width: 760px">
    <div class="auth-card">
      <h1>录入人物</h1>
      <p class="sub">先录基本信息。如果已经知道父亲，可以在这里一并挂上；也可以保存后再到人物页添加子女。</p>
      <div v-if="error" class="alert">{{ error }}</div>
      <form v-if="canEnter" @submit.prevent="submit">
        <div class="form-grid">
          <PersonNameFields
            v-model:surname="form.surname"
            v-model:given-name="form.given_name"
            :hint="surnameHint"
          />
          <div class="field"><label>字/号</label><input v-model="form.aliasText" placeholder="多个用逗号隔开" /></div>
          <div class="field"><label>性别</label><select v-model="form.gender"><option value="male">男</option><option value="female">女</option><option value="unknown">未填</option></select></div>
          <div class="field"><label>行第</label><input v-model="form.rank" placeholder="如 行一" /></div>
          <div class="field"><label>出生年</label><input v-model.number="form.birth_year" type="number" /></div>
          <div class="field"><label>卒年</label><input v-model.number="form.death_year" type="number" /></div>
          <div class="field"><label>籍贯</label><input v-model="form.native_place" /></div>
          <div class="field"><label>配氏</label><input v-model="form.spouse" placeholder="如 配张氏" /></div>
        </div>
        <div class="field"><label>生平</label><textarea v-model="form.bio" rows="4"></textarea></div>
        <div class="field"><label>自传 · 自述</label><textarea v-model="form.memoir" rows="4" placeholder="第一人称自述，可后补"></textarea></div>
        <MediaEditor v-model="photos" kind="photo" title="人物照片" add-label="添加照片" hint="照片地址、标题和说明都可以手写，也可以从本机上传。上传后按姓存进 uploads 目录。" :surname="surname" />
        <MediaEditor v-model="videos" kind="video" title="人物影像" add-label="添加视频" hint="视频地址、封面、标题和说明都可以手写，也可以从本机上传。上传后按姓存进 uploads 目录。" :surname="surname" />
        <div class="field">
          <label>父亲（选填）</label>
          <p class="hint">始祖不用填。选了父亲后，保存时就会写入父子关系。</p>
          <PersonPicker
            v-model="form.father_id"
            :persons="persons"
            :genealogy-id="gid"
            empty-label="不设父亲（作为始祖或暂未挂上）"
          />
        </div>
        <button class="btn" type="submit" :disabled="busy">{{ busy ? '保存中…' : '保存人物' }}</button>
        <router-link :to="'/genealogies/' + gid" class="btn ghost">取消</router-link>
      </form>
      <router-link v-else :to="'/genealogies/' + gid" class="btn ghost">返回谱书</router-link>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { genealogyApi } from '../api/index.js';
import { notify } from '../store.js';
import PersonPicker from '../components/PersonPicker.vue';
import MediaEditor from '../components/MediaEditor.vue';
import { filledMedia } from '../utils/media.js';
import PersonNameFields from '../components/PersonNameFields.vue';

const route = useRoute();
const router = useRouter();
const gid = route.params.id;
const persons = ref([]);
const photos = ref([]);
const videos = ref([]);
const surname = computed(() => form.surname);
const surnameHint = computed(() => (
  form.surname ? '这部谱姓' + form.surname + '，这里只填名。' : '谱里通常只写名，姓单独存放。'
));
const form = reactive({
  surname: '', given_name: '', aliasText: '', gender: 'male', rank: '',
  birth_year: null, death_year: null, native_place: '', spouse: '', bio: '', memoir: '',
  father_id: String(route.query.father || ''),
});
const busy = ref(false);
const error = ref('');
const canEnter = ref(true);

onMounted(async () => {
  try {
    const gr = await genealogyApi.get(gid);
    if (!gr.genealogy?.permissions?.can_enter) {
      canEnter.value = false;
      error.value = '你还不能在这部谱里录入人物。请先申请加入，等谱管理员同意。';
      return;
    }
    form.surname = gr.genealogy?.surname_name || '';
    persons.value = (await genealogyApi.persons(gid)).persons || [];
  } catch (err) {
    error.value = err.message;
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
    if (form.father_id) payload.father_id = form.father_id;
    payload.media = [...filledMedia(photos.value, 'photo'), ...filledMedia(videos.value, 'video')];
    const r = await genealogyApi.createPerson(gid, payload);
    notify('人物「' + payload.surname + payload.given_name + '」已录入' + (form.father_id ? '，并已挂上父亲' : ''));
    router.push('/persons/' + r.person.id);
  } catch (err) {
    error.value = err.message;
  } finally {
    busy.value = false;
  }
}
</script>
