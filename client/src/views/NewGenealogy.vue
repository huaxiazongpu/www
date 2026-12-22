<template>
  <div class="auth-wrap" style="max-width: 620px">
    <div class="auth-card">
      <h1>新建谱书</h1>
      <p class="sub">总谱名称和各项说明都可以自己填写。先建一部谱，再往里录人物、挂父子关系。默认存为草稿，不会公开。</p>
      <div v-if="error" class="alert">{{ error }}</div>
      <form @submit.prevent="submit">
        <div class="form-grid">
          <div class="field">
            <label>姓氏 *</label>
            <input v-model="form.surname" placeholder="如 李、何、欧阳" />
            <div class="hint">填汉字姓氏。库里没有这个姓时会自动建档。</div>
          </div>
          <div class="field"><label>总谱名称 *</label><input v-model="form.name" placeholder="如 李氏族谱·陇西堂" /></div>
          <div class="field"><label>房支</label><input v-model="form.branch" placeholder="如 长房" /></div>
          <div class="field"><label>地域</label><input v-model="form.place" placeholder="如 安徽怀宁" /></div>
          <div class="field"><label>版本</label><input v-model="form.version" placeholder="如 2026 整理本" /></div>
          <div class="field"><label>编者</label><input v-model="form.editor" /></div>
          <div class="field"><label>成书年代</label><input v-model="form.era" placeholder="如 清乾隆旧谱" /></div>
          <div class="field"><label>来源类型</label><input v-model="form.source_type" placeholder="如 影印本、转录本" /></div>
        </div>
        <div class="field">
          <label>关联祠堂（选填）</label>
          <select v-model="form.hall_id">
            <option value="">暂不关联</option>
            <option v-for="h in halls" :key="h.id" :value="h.id">{{ h.name }}{{ h.hall_name ? ' · ' + h.hall_name : '' }}</option>
          </select>
        </div>
        <div class="field"><label>说明</label><textarea v-model="form.description" rows="3" placeholder="这部谱的来源、整理经过等"></textarea></div>
        <button class="btn" type="submit" :disabled="busy">{{ busy ? '创建中…' : '创建谱书' }}</button>
        <router-link to="/genealogies" class="btn ghost">取消</router-link>
      </form>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { genealogyApi, hallApi } from '../api/index.js';
import { notify } from '../store.js';

const router = useRouter();
const halls = ref([]);
const form = reactive({
  surname: '', name: '', branch: '', place: '', version: '',
  editor: '', era: '', source_type: '', description: '', hall_id: '',
});

onMounted(async () => {
  try {
    halls.value = (await hallApi.list()).halls || [];
  } catch {
    halls.value = [];
  }
});
const busy = ref(false);
const error = ref('');

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    const payload = {};
    Object.entries(form).forEach(([k, v]) => { if (v) payload[k] = v; });
    const r = await genealogyApi.create(payload);
    notify('谱书已创建，默认存为草稿，继续录入人物吧');
    router.push('/genealogies/' + r.genealogy.id);
  } catch (err) {
    error.value = err.message;
  } finally {
    busy.value = false;
  }
}
</script>
