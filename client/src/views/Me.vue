<template>
  <div class="profile">
    <aside class="profile-side">
      <div class="avatar">{{ (store.user?.display_name || store.user?.username || '谱').slice(0, 1) }}</div>
      <h2>{{ store.user?.display_name || store.user?.username }}</h2>
      <span class="role-badge">{{ roleLabel }}</span>
      <div class="merit-badge">功德 {{ store.user?.merit_points || 0 }}</div>
      <p class="small muted" style="margin-top:10px">
        <router-link :to="'/view/user/' + store.user?.id" class="inline-link">看我的公开页</router-link>
      </p>
      <button class="btn ghost logout-btn" type="button" @click="logout">退出</button>
    </aside>

    <section class="profile-main">
      <h3>账号信息</h3>
      <div class="info-row"><span class="k">用户名</span><span class="v">{{ store.user?.username }}</span></div>
      <div class="info-row">
        <span class="k">账号 ID</span>
        <span class="v">
          <code class="copy-id" :class="{ copied: copiedUid }" @click="copyUid">{{ store.user?.id || '—' }}</code>
          <span class="id-hint">点击复制</span>
        </span>
      </div>
      <div class="info-row"><span class="k">邮箱</span><span class="v">{{ store.user?.email || '未填写' }}</span></div>
      <div class="info-row"><span class="k">角色</span><span class="v">{{ roleLabel }}</span></div>
      <div class="info-row"><span class="k">负责房支</span><span class="v">{{ store.user?.claimed_branch || '未认领' }}</span></div>
      <div class="info-row"><span class="k">注册时间</span><span class="v">{{ formatTime(store.user?.created_at) }}</span></div>
      <div class="info-row"><span class="k">功德积分</span><span class="v">{{ store.user?.merit_points || 0 }}</span></div>

      <h3 style="margin-top: 26px">功德记录</h3>
      <p v-if="!meritLogs.length" class="muted">还没有功德记录。创建祠堂、录入人物、发布谱书都会加分。</p>
      <ul v-else class="out-list">
        <li v-for="log in meritLogs" :key="log.id">
          {{ log.note || log.action }}
          <span class="tag tag-pub">+{{ log.points }}</span>
          <em class="id-hint">{{ formatTime(log.created_at) }}</em>
        </li>
      </ul>

      <h3 style="margin-top: 26px">关注</h3>
      <p>
        关注 {{ following.length }} 人 · 粉丝 {{ followers.length }} 人
        · <router-link to="/messages" class="inline-link">打开私信</router-link>
      </p>
      <ul v-if="following.length" class="out-list">
        <li v-for="u in following" :key="u.id">
          <router-link :to="'/view/user/' + u.id" class="inline-link">{{ u.display_name || u.username }}</router-link>
          <router-link :to="'/messages/' + u.id" class="inline-link">私信</router-link>
        </li>
      </ul>
      <p v-else class="muted">还没有关注别人。到对方公开页可以点关注。</p>

      <h3 style="margin-top: 26px">我的待办</h3>
      <div v-if="loadingTodo" class="muted">加载中…</div>
      <template v-else>
        <div v-if="incoming.length" class="todo-block">
          <p class="muted">下面这些谱想把人物绑定到你的账号，需要你本人确认：</p>
          <div v-for="c in incoming" :key="c.id" class="todo-item">
            <div class="todo-info">
              <strong>{{ c.genealogy_name }}</strong>
              <span>{{ c.type === 'bind' ? '认领人物 ' + personLabel(c) : '加入族谱' }}</span>
              <em v-if="c.note">附言：{{ c.note }}</em>
            </div>
            <div class="todo-btns">
              <button class="btn" @click="decide(c, 'approve')">同意</button>
              <button class="btn ghost" @click="decide(c, 'reject')">拒绝</button>
            </div>
          </div>
        </div>

        <div v-if="toApprove.length" class="todo-block">
          <p class="muted">这些申请人等你作为谱管理员审批：</p>
          <div v-for="c in toApprove" :key="c.id" class="todo-item">
            <div class="todo-info">
              <strong>{{ c.genealogy_name }}</strong>
              <span>{{ c.target_user_name }} 申请{{ c.type === 'bind' ? '认领人物 ' + personLabel(c) : '加入族谱' }}</span>
              <em v-if="c.note">附言：{{ c.note }}</em>
            </div>
            <div class="todo-btns">
              <button class="btn" @click="decide(c, 'approve')">同意</button>
              <button class="btn ghost" @click="decide(c, 'reject')">拒绝</button>
            </div>
          </div>
        </div>

        <div v-if="outgoing.length" class="todo-block">
          <p class="muted">我发起的申请：</p>
          <ul class="out-list">
            <li v-for="c in outgoing" :key="c.id">
              {{ c.genealogy_name }} · {{ c.type === 'bind' ? '认领人物' : '加入族谱' }}
              <span class="tag" :class="statusClass(c.status)">{{ statusLabel(c.status) }}</span>
              <button v-if="c.status === 'pending'" class="linkish" @click="cancel(c)">撤回</button>
            </li>
          </ul>
        </div>

        <p v-if="!incoming.length && !toApprove.length && !outgoing.length" class="muted">暂时没有待办。认领人物、加入族谱的申请会出现在这里。</p>
      </template>

      <h3 style="margin-top: 26px">修谱</h3>
      <p><router-link to="/people" class="inline-link">进入我的人物 →</router-link></p>
      <p><router-link to="/genealogies" class="inline-link">进入我的谱书 →</router-link></p>
      <p>本人、祖先、族人都可以单独建档。谱书用来挂世系；改动先存草稿，确认后发布。</p>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { store, notify, askConfirm, copyId } from '../store.js';
import { authApi, claimApi, personApi, setToken, userApi } from '../api/index.js';

const router = useRouter();

const roleMap = {
  member: '登录族人',
  collector: '采录员',
  branch_owner: '支系维护人',
  chief_editor: '主事人',
  admin: '系统管理员',
};
const roleLabel = computed(() => roleMap[store.user?.role] || store.user?.role || '');
const incoming = ref([]);
const toApprove = ref([]);
const outgoing = ref([]);
const loadingTodo = ref(true);
const personNames = ref({});
const meritLogs = ref([]);
const following = ref([]);
const followers = ref([]);
const copiedUid = ref(false);
async function copyUid() {
  if (!store.user?.id) return;
  await copyId(store.user.id);
  copiedUid.value = true;
  setTimeout(() => { copiedUid.value = false; }, 1500);
}

function formatTime(v) {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString('zh-CN');
}
function personLabel(c) {
  return personNames.value[c.person_id] || c.person_id || '—';
}
function statusLabel(s) {
  return { pending: '待处理', approved: '已同意', rejected: '已拒绝' }[s] || s;
}
function statusClass(s) {
  return s === 'approved' ? 'tag-pub' : s === 'rejected' ? 'tag-draft' : '';
}

async function load() {
  loadingTodo.value = true;
  try {
    try {
      store.user = (await authApi.me()).user;
    } catch { /* 保持现有登录态 */ }
    const [merit, followees, fans] = await Promise.all([
      userApi.merit().catch(() => ({ logs: [] })),
      userApi.following().catch(() => ({ users: [] })),
      userApi.followers().catch(() => ({ users: [] })),
    ]);
    meritLogs.value = merit.logs || [];
    following.value = followees.users || [];
    followers.value = fans.users || [];
    const r = await claimApi.mine();
    incoming.value = r.incoming;
    toApprove.value = r.toApprove;
    outgoing.value = r.outgoing;
    const ids = [...new Set([...incoming.value, ...toApprove.value, ...outgoing.value]
      .filter((c) => c.person_id).map((c) => c.person_id))];
    if (ids.length) {
      const sets = await Promise.all(ids.map((id) => personApi.get(id).catch(() => null)));
      const names = {};
      sets.forEach((s, i) => { if (s) names[ids[i]] = s.person.name; });
      personNames.value = names;
    }
  } catch (err) {
    notify('加载待办失败：' + err.message, 'error');
  } finally {
    loadingTodo.value = false;
  }
}

async function decide(c, action) {
  const label = action === 'approve' ? '同意' : '拒绝';
  if (!await askConfirm(label + '这条申请？')) return;
  try {
    await claimApi[action](c.id);
    notify('已' + label);
    await load();
  } catch (err) {
    notify('操作失败：' + err.message, 'error');
  }
}

async function cancel(c) {
  if (!await askConfirm('撤回这条申请？')) return;
  try {
    await claimApi.cancel(c.id);
    notify('已撤回');
    await load();
  } catch (err) {
    notify('撤回失败：' + err.message, 'error');
  }
}

function logout() {
  setToken(null);
  store.user = null;
  router.push('/');
}

onMounted(load);
</script>

<style scoped>
.todo-block { margin-bottom: 22px; }
.todo-item { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; margin-bottom: 8px; }
.todo-info { display: flex; flex-direction: column; gap: 3px; font-size: 14px; }
.todo-info strong { color: var(--ink); }
.todo-info em { color: var(--muted); font-style: normal; font-size: 12px; }
.todo-btns { display: flex; gap: 8px; flex-shrink: 0; }
.out-list { list-style: none; padding: 0; margin: 0; }
.out-list li { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
.linkish { background: none; border: none; color: var(--accent, #8b2635); cursor: pointer; font-size: 13px; padding: 0; margin-left: auto; }
.id-hint { color: var(--muted); font-size: 12px; margin-left: 8px; }
.logout-btn { display: block; width: 100%; margin-top: 18px; }
</style>
