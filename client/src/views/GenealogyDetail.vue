<template>
  <div v-if="loading" class="muted">加载中…</div>
  <div v-else-if="error" class="alert">{{ error }}</div>
  <div v-else>
    <div class="page-head">
      <div>
        <router-link to="/genealogies" class="back">← 我的谱书</router-link>
        <h1>{{ g.name }}</h1>
      </div>
      <div class="head-actions">
        <button v-if="canPublish && g.status === 'draft'" class="btn" @click="publish">发布这部谱</button>
        <button v-else-if="canPublish" class="btn ghost" @click="publish">更新此谱</button>
        <router-link v-if="canEnter" :to="'/genealogies/' + g.id + '/persons/new'" class="btn ghost">录入人物</router-link>
        <router-link v-if="canManage || perms.role === 'branch_admin'" :to="'/genealogies/' + g.id + '/admins'" class="btn ghost">权限管理</router-link>
      </div>
    </div>

    <div class="card pad">
      <h2 class="section-title">谱书信息</h2>
      <p class="muted">{{ canEditInfo ? '总谱名称和各项说明都可以自己改。保存后如需公开，再点发布或更新。' : '你在这部谱里是' + roleLabel + '，可以录入人物并修改自己录入的条目。' }}</p>
      <div v-if="infoMsg" class="alert">{{ infoMsg }}</div>
      <form v-if="canEditInfo" @submit.prevent="saveInfo">
        <div class="form-grid">
          <div class="field"><label>姓氏 *</label><input v-model="info.surname" /></div>
          <div class="field"><label>总谱名称 *</label><input v-model="info.name" /></div>
          <div class="field"><label>房支</label><input v-model="info.branch" /></div>
          <div class="field"><label>地域</label><input v-model="info.place" /></div>
          <div class="field"><label>版本</label><input v-model="info.version" /></div>
          <div class="field"><label>编者</label><input v-model="info.editor" /></div>
          <div class="field"><label>成书年代</label><input v-model="info.era" /></div>
          <div class="field"><label>来源类型</label><input v-model="info.source_type" /></div>
        </div>
        <div class="field">
          <label>关联祠堂</label>
          <select v-model="info.hall_id">
            <option value="">暂不关联</option>
            <option v-for="h in halls" :key="h.id" :value="h.id">{{ h.name }}{{ h.hall_name ? ' · ' + h.hall_name : '' }}</option>
          </select>
        </div>
        <div class="field"><label>说明</label><textarea v-model="info.description" rows="3"></textarea></div>
        <p class="muted">状态：{{ g.status === 'published' ? '已发布 · 第 ' + (g.version_no || 1) + ' 版' : '草稿' }}</p>
        <button class="btn" type="submit" :disabled="infoBusy">{{ infoBusy ? '保存中…' : '保存谱书信息' }}</button>
      </form>
      <div v-else class="muted">
        <p>{{ g.surname_name }} · {{ g.branch || '未分房支' }} · {{ g.place || '未填地域' }}</p>
        <p>状态：{{ g.status === 'published' ? '已发布 · 第 ' + (g.version_no || 1) + ' 版' : '草稿' }}</p>
      </div>
      <div class="join-row">
        <button v-if="!isMember" class="btn ghost" @click="join" :disabled="joinBusy">{{ joinBusy ? '提交中…' : '申请加入此谱' }}</button>
        <span v-else class="tag tag-pub">已加入</span>
        <span class="muted">加入需谱管理员同意。加入后可以录入人物，并修改自己录入的条目。认领人物也会自动成为本谱成员。</span>
      </div>
    </div>

    <section class="card pad" style="margin-top: 18px">
      <h2 class="section-title">人物（{{ persons.length }}）</h2>
      <table v-if="persons.length" class="data-table">
        <thead><tr><th>名</th><th>字/号</th><th>生卒</th><th>状态</th><th></th></tr></thead>
        <tbody>
          <tr v-for="p in persons" :key="p.id">
            <td><router-link :to="'/persons/' + p.id">{{ p.given_name || p.name }}</router-link></td>
            <td>{{ (p.alias || []).join('、') || '—' }}</td>
            <td>{{ years(p) }}</td>
            <td><span class="tag" :class="p.status === 'published' ? 'tag-pub' : 'tag-draft'">{{ p.status === 'published' ? '已发布' : '草稿' }}</span></td>
            <td><router-link :to="'/persons/' + p.id">{{ p.can_edit ? '编辑' : '查看' }}</router-link></td>
          </tr>
        </tbody>
      </table>
      <p v-else class="muted">还没有人物。点「录入人物」先加始祖，再到人物页用「添加子女」往下长。</p>
    </section>

    <section class="card pad" style="margin-top: 18px">
      <h2 class="section-title">世系图（由父子关系生成）</h2>
      <p v-if="!lineage.length" class="muted empty-state">还没有父子关系。到人物页给某人设置父亲后，这里会自动生成。</p>
      <div v-else class="tree"><ul><LineageNode v-for="n in lineage" :key="n.id" :node="n" :genealogy-id="g.id" editable /></ul></div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { computed } from 'vue';
import { store } from '../store.js';
import { genealogyApi, claimApi, hallApi } from '../api/index.js';
import { notify, askConfirm } from '../store.js';
import LineageNode from '../components/LineageNode.vue';
import { mapClanLineage } from '../utils/personName.js';

const route = useRoute();
const gid = route.params.id;
const g = ref(null);
const persons = ref([]);
const lineage = ref([]);
const loading = ref(true);
const error = ref('');
const joinBusy = ref(false);
const halls = ref([]);
const infoBusy = ref(false);
const infoMsg = ref('');
const info = reactive({
  surname: '', name: '', branch: '', place: '', version: '',
  editor: '', era: '', source_type: '', description: '', hall_id: '',
});
const isMember = computed(() => {
  const me = store.user?.id;
  return !!me && (g.value?.contributors || []).some((id) => String(id) === String(me));
});
const perms = computed(() => g.value?.permissions || {});
const canManage = computed(() => !!perms.value.can_manage);
const canPublish = computed(() => !!perms.value.can_publish);
const canEnter = computed(() => !!perms.value.can_enter);
const canEditInfo = computed(() => !!perms.value.can_edit_info);
const roleLabel = computed(() => ({
  owner: '主事人',
  admin: '谱管理员',
  branch_admin: '分支管理员',
  contributor: '录入人',
  viewer: '访客',
}[perms.value.role] || '成员'));

async function load() {
  try {
    const [gr, pr, lr, hr] = await Promise.all([
      genealogyApi.get(gid), genealogyApi.persons(gid), genealogyApi.lineage(gid), hallApi.list(),
    ]);
    g.value = gr.genealogy;
    persons.value = pr.persons;
    lineage.value = mapClanLineage(lr.lineage || []);
    halls.value = hr.halls || [];
    Object.assign(info, {
      surname: gr.genealogy.surname_name || '',
      name: gr.genealogy.name || '',
      branch: gr.genealogy.branch || '',
      place: gr.genealogy.place || '',
      version: gr.genealogy.version || '',
      editor: gr.genealogy.editor || '',
      era: gr.genealogy.era || '',
      source_type: gr.genealogy.source_type || '',
      description: gr.genealogy.description || '',
      hall_id: gr.genealogy.hall_id || '',
    });
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

async function saveInfo() {
  infoMsg.value = '';
  infoBusy.value = true;
  try {
    const r = await genealogyApi.update(gid, { ...info });
    g.value = r.genealogy;
    infoMsg.value = '谱书信息已保存';
    notify('谱书信息已保存');
  } catch (err) {
    infoMsg.value = err.message;
  } finally {
    infoBusy.value = false;
  }
}

async function publish() {
  const isUpdate = g.value.status === 'published';
  const ask = isUpdate
    ? '把当前的人物和内容更新到前台（版本 ' + (g.value.version_no + 1) + '），确定吗？'
    : '发布后这部谱和其中所有人物都会公开，确定吗？';
  if (!await askConfirm(ask)) return;
  try {
    await genealogyApi.publish(gid);
    await load();
    notify(
      (isUpdate ? '已更新到第 ' + g.value.version_no + ' 版' : '发布成功') +
      '：这部谱和其中 ' + persons.value.length + ' 位人物已公开，可在前台查看'
    );
  } catch (err) {
    notify((isUpdate ? '更新失败：' : '发布失败：') + err.message, 'error');
  }
}

async function join() {
  joinBusy.value = true;
  try {
    await claimApi.create({
      genealogy_id: gid, type: 'join', target_user_id: store.user.id, direction: 'apply',
    });
    notify('已申请加入，等谱管理员同意');
  } catch (err) {
    notify('申请失败：' + err.message, 'error');
  } finally {
    joinBusy.value = false;
  }
}

function years(p) {
  return [p.birth_year, p.death_year].filter((v) => v !== null && v !== undefined).join('—') || '—';
}
</script>
