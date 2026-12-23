<template>
  <div v-if="loading" class="muted">加载中…</div>
  <div v-else-if="error" class="alert">{{ error }}</div>
  <div v-else class="auth-wrap" style="max-width: 860px">
    <div class="auth-card">
      <h1>权限管理 · {{ gName }}</h1>
      <p class="sub"><router-link :to="'/genealogies/' + gid" class="inline-link">← 返回谱书</router-link></p>

      <h3>主事人</h3>
      <p class="muted">{{ owner.name || '未设置' }}（创建者，管整部谱）</p>

      <div class="divider"></div>

      <h3>谱管理员</h3>
      <p class="muted">可管理整部谱的人物与发布，但不能增删管理员。只有主事人能添加管理员；录入人物不会自动成为管理员。</p>
      <ul class="rel-list">
        <li v-for="a in admins" :key="a.user_id">
          <span>{{ a.name }}</span>
          <button v-if="canGrant" class="btn ghost" @click="removeAdmin(a)">移除</button>
        </li>
      </ul>
      <p v-if="!admins.length" class="muted">还没有谱管理员。</p>
      <div v-if="canGrant" class="inline-form">
        <input v-model="adminQuery" placeholder="搜用户名或昵称" @input="search('admin')" />
        <select v-model="adminPick">
          <option value="">选择用户</option>
          <option v-for="u in adminResults" :key="u.id" :value="u.id">{{ u.display_name }}（{{ u.username }}）</option>
        </select>
        <button class="btn" :disabled="!adminPick" @click="addAdmin">添加</button>
      </div>

      <div class="divider"></div>

      <h3>分支管理员</h3>
      <p class="muted">绑定到某个人物为根，对其本人及所有后代有增删改查权。例如设「第十七世某某」后，他下面的人都能管。</p>
      <ul class="rel-list">
        <li v-for="b in branchAdmins" :key="b.user_id">
          <span>{{ b.name }} → 管辖 {{ b.root_name }}（{{ b.root_person_id }}）<em v-if="b.note">：{{ b.note }}</em></span>
          <button v-if="canGrant" class="btn ghost" @click="removeBranchAdmin(b)">移除</button>
        </li>
      </ul>
      <p v-if="!branchAdmins.length" class="muted">还没有分支管理员。</p>
      <template v-if="canGrant">
        <div class="inline-form">
          <input v-model="branchQuery" placeholder="搜用户名或昵称" @input="search('branch')" />
          <select v-model="branchPick">
            <option value="">选择用户</option>
            <option v-for="u in branchResults" :key="u.id" :value="u.id">{{ u.display_name }}（{{ u.username }}）</option>
          </select>
        </div>
        <div class="inline-form">
          <PersonPicker
            v-model="branchRoot"
            :persons="persons"
            :genealogy-id="gid"
            empty-label="选择管辖的起始人物"
          />
          <input v-model="branchNote" placeholder="备注（可选）" />
        </div>
        <button class="btn" :disabled="!branchPick || !branchRoot" @click="addBranchAdmin">设置分支管理员</button>
      </template>

      <div class="divider"></div>

      <h3>认领 / 加入申请</h3>
      <p class="muted">认领人物、加入族谱都要在这里审批。邀请由被绑定人确认；申请由谱管理员同意。</p>
      <div v-if="claims.length" class="claim-list">
        <div v-for="c in claims" :key="c.id" class="claim-item">
          <div class="claim-info">
            <strong>{{ c.target_user_name }}</strong>
            <span>{{ c.type === 'bind' ? '认领人物' : '加入族谱' }} · {{ c.direction === 'invite' ? '谱方邀请' : '用户申请' }}</span>
            <em v-if="c.person_id">人物：{{ personName(c.person_id) }}</em>
            <em v-if="c.note">附言：{{ c.note }}</em>
            <span class="tag" :class="c.status === 'approved' ? 'tag-pub' : c.status === 'rejected' ? 'tag-draft' : ''">{{ statusLabel(c.status) }}</span>
          </div>
          <div v-if="c.status === 'pending'" class="claim-btns">
            <button class="btn" @click="decide(c, 'approve')">同意</button>
            <button class="btn ghost" @click="decide(c, 'reject')">拒绝</button>
          </div>
        </div>
      </div>
      <p v-else class="muted">暂时没有申请。</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { genealogyApi, claimApi, userApi } from '../api/index.js';
import { notify, askConfirm } from '../store.js';
import PersonPicker from '../components/PersonPicker.vue';

const route = useRoute();
const gid = route.params.id;
const gName = ref('');
const owner = ref({});
const admins = ref([]);
const branchAdmins = ref([]);
const persons = ref([]);
const claims = ref([]);
const canGrant = ref(false);
const loading = ref(true);
const error = ref('');

const adminQuery = ref(''); const adminResults = ref([]); const adminPick = ref('');
const branchQuery = ref(''); const branchResults = ref([]); const branchPick = ref('');
const branchRoot = ref(''); const branchNote = ref('');

let searchTimer = null;
async function search(kind) {
  const q = (kind === 'admin' ? adminQuery : branchQuery).value.trim();
  clearTimeout(searchTimer);
  if (!q) { (kind === 'admin' ? adminResults : branchResults).value = []; return; }
  searchTimer = setTimeout(async () => {
    try {
      const r = await userApi.search(q);
      (kind === 'admin' ? adminResults : branchResults).value = r.users;
    } catch (err) { notify('搜索失败：' + err.message, 'error'); }
  }, 250);
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [gr, ar, pr, cr] = await Promise.all([
      genealogyApi.get(gid), genealogyApi.admins(gid),
      genealogyApi.persons(gid), claimApi.forGenealogy(gid),
    ]);
    gName.value = gr.genealogy.name;
    canGrant.value = !!gr.genealogy.permissions?.can_grant;
    owner.value = ar.owner || {};
    admins.value = ar.admins || [];
    branchAdmins.value = ar.branch_admins || [];
    persons.value = pr.persons || [];
    claims.value = cr.claims || [];
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

function personName(id) {
  const p = persons.value.find((x) => x.id === id);
  return (p && (p.given_name || p.name)) || id;
}
function statusLabel(s) { return { pending: '待处理', approved: '已同意', rejected: '已拒绝' }[s] || s; }

async function addAdmin() {
  try {
    await genealogyApi.addAdmin(gid, adminPick.value);
    notify('已添加谱管理员');
    adminPick.value = ''; adminQuery.value = ''; adminResults.value = [];
    await load();
  } catch (err) { notify('添加失败：' + err.message, 'error'); }
}
async function removeAdmin(a) {
  if (!await askConfirm('移除谱管理员「' + a.name + '」？')) return;
  try {
    await genealogyApi.removeAdmin(gid, a.user_id);
    notify('已移除'); await load();
  } catch (err) { notify('失败：' + err.message, 'error'); }
}
async function addBranchAdmin() {
  try {
    await genealogyApi.addBranchAdmin(gid, branchPick.value, branchRoot.value, branchNote.value);
    notify('分支管理员已设置');
    branchPick.value = ''; branchRoot.value = ''; branchNote.value = '';
    branchQuery.value = ''; branchResults.value = [];
    await load();
  } catch (err) { notify('设置失败：' + err.message, 'error'); }
}
async function removeBranchAdmin(b) {
  if (!await askConfirm('移除分支管理员「' + b.name + '」？')) return;
  try {
    await genealogyApi.removeBranchAdmin(gid, b.user_id);
    notify('已移除'); await load();
  } catch (err) { notify('失败：' + err.message, 'error'); }
}
async function decide(c, action) {
  const label = action === 'approve' ? '同意' : '拒绝';
  if (!await askConfirm(label + '这条申请？')) return;
  try {
    await claimApi[action](c.id);
    notify('已' + label); await load();
  } catch (err) { notify('操作失败：' + err.message, 'error'); }
}

onMounted(load);
</script>

<style scoped>
.rel-list { list-style: none; padding: 0; margin: 8px 0 12px; }
.rel-list li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
.rel-list em { color: var(--ink-soft); font-style: normal; font-size: 12px; }
.inline-form { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 10px; }
.inline-form input, .inline-form select { flex: 1; min-width: 180px; padding: 9px 11px; border: 1px solid var(--line); border-radius: 5px; background: #fff; color: var(--ink); }
.inline-form :deep(.person-picker) { flex: 1; min-width: 320px; }
.claim-list { margin-top: 8px; }
.claim-item { display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 12px; border: 1px solid var(--line); border-radius: 8px; margin-bottom: 8px; }
.claim-info { display: flex; flex-direction: column; gap: 3px; font-size: 14px; }
.claim-info em { color: var(--ink-soft); font-style: normal; font-size: 12px; }
.claim-btns { display: flex; gap: 8px; flex-shrink: 0; }
</style>
