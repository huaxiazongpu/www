<template>
  <div v-if="loading" class="muted">加载中…</div>
  <div v-else-if="error" class="alert">{{ error }}</div>
  <div v-else class="auth-wrap" style="max-width: 760px">
    <div class="auth-card">
      <div class="page-head" style="margin-bottom: 8px">
        <div>
          <router-link to="/people" class="back">← 我的人物</router-link>
          <h1>{{ canEdit ? '编辑人物' : '查看人物' }} · {{ headingName }}</h1>
        </div>
        <div class="head-actions">
          <button v-if="!genealogyId" class="btn" @click="publish">{{ person.status === 'published' ? '更新到前台' : '发布人物' }}</button>
          <router-link v-if="person.status === 'published'" :to="'/view/person/' + person.id" class="btn ghost">看公开页</router-link>
        </div>
      </div>
      <p v-if="genealogyId" class="sub">所属谱书：<router-link :to="'/genealogies/' + genealogyId">{{ genealogyName }}</router-link></p>
      <p v-else class="sub">这是一份独立人物档案。本人、祖先、族人都可以由你来写，也可以直接连父亲和子女。</p>
      <p v-if="genealogyId && !canEdit" class="muted">你只能修改自己录入或认领的人物。这条由别人维护。</p>
      <div class="pid-row">
        <span class="muted">人物 ID（PID）：</span>
        <code class="copy-id" :class="{ copied: copiedPid }" @click="copyPid">{{ person.id }}</code>
        <span class="muted">点击复制</span>
      </div>
      <div v-if="message" class="alert">{{ message }}</div>

      <div v-if="genealogyId" class="claim-box">
        <template v-if="person.claimed_by">
          <span class="tag tag-pub">已被认领</span>
          <span class="muted">认领账号：{{ claimOwnerName || person.claimed_by }}</span>
        </template>
        <template v-else>
          <span class="muted">这条人物还没有人认领。如果你是本族族人，可以申请认领后维护自己的信息。</span>
          <button class="btn ghost" @click="claimPerson" :disabled="claimBusy">{{ claimBusy ? '提交中…' : '申请认领此人物' }}</button>
        </template>
      </div>

      <form @submit.prevent="save">
        <fieldset :disabled="!canEdit" class="plain-fieldset">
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
            :disabled="!canEdit"
            :hint="genealogyId ? '谱里通常只写名，姓单独存放。' : '姓和名分开填写。'"
          />
          <div class="field"><label>字/号</label><input v-model="form.aliasText" /></div>
          <div class="field"><label>性别</label><select v-model="form.gender"><option value="male">男</option><option value="female">女</option><option value="unknown">未填</option></select></div>
          <div class="field"><label>行第</label><input v-model="form.rank" /></div>
          <div class="field"><label>出生年</label><input v-model.number="form.birth_year" type="number" /></div>
          <div class="field"><label>卒年</label><input v-model.number="form.death_year" type="number" /></div>
          <div class="field"><label>籍贯</label><input v-model="form.native_place" /></div>
          <div class="field"><label>配氏</label><input v-model="form.spouse" /></div>
        </div>
        <div class="field"><label>生平</label><textarea v-model="form.bio" rows="4"></textarea></div>
        <div class="field"><label>自传 · 自述</label><textarea v-model="form.memoir" rows="4" placeholder="第一人称自述，可后补"></textarea></div>
        <MediaEditor v-model="photos" kind="photo" title="人物照片" add-label="添加照片" hint="照片地址、标题和说明都可以手写，也可以从本机上传。上传后按姓存进 uploads 目录。" :surname="surname" />
        <MediaEditor v-model="videos" kind="video" title="人物影像" add-label="添加视频" hint="视频地址、封面、标题和说明都可以手写，也可以从本机上传。上传后按姓存进 uploads 目录。" :surname="surname" />
        </fieldset>
        <button v-if="canEdit" class="btn" type="submit" :disabled="busy">{{ busy ? '保存中…' : '保存修改' }}</button>
      </form>

      <div v-if="!genealogyId" class="divider"></div>
      <div v-if="!genealogyId">
        <h3>挂进谱书</h3>
        <p class="muted">挂进去之后，这部谱的世系图里就能看到这些人。</p>
        <div class="field">
          <select v-model="attachId">
            <option value="">选择一部谱书</option>
            <option v-for="g in myGenealogies" :key="g.id" :value="g.id">{{ g.name }}</option>
          </select>
        </div>
        <button class="btn" @click="attach" :disabled="!attachId || attachBusy">{{ attachBusy ? '挂入中…' : '挂进这部谱' }}</button>
      </div>

      <div class="divider"></div>

      <h3>父亲</h3>
      <p class="muted">当前：{{ fatherName || '未设置' }}</p>
      <template v-if="canEditRelations">
      <PersonPicker
        v-model="fatherId"
        :persons="fatherCandidates"
        :genealogy-id="genealogyId"
        empty-label="选择父亲"
      />
      <div class="inline-form">
        <button class="btn" @click="setFather" :disabled="!fatherId">设置父亲</button>
        <button v-if="fatherId" class="btn ghost" @click="clearFather">清除</button>
      </div>
      </template>

      <div class="divider"></div>

      <h3>子女</h3>
      <p class="muted">已登记 {{ children.length }} 位：</p>
      <ul v-if="children.length" class="rel-list">
        <li v-for="c in children" :key="c.id">
          <router-link :to="'/persons/' + c.id">{{ c.name }}</router-link>
          <button v-if="canEditRelations" class="btn ghost" @click="removeChild(c)">移除</button>
        </li>
      </ul>
      <p v-else class="muted">还没有登记子女。</p>

      <div v-if="canEditRelations" class="child-create">
        <h4>添加子女</h4>
        <p class="muted">直接写出下一代。保存后会自动挂上父子关系，可继续点进子女页往下加。</p>
        <div class="form-grid">
          <PersonNameFields
            v-model:surname="childForm.surname"
            v-model:given-name="childForm.given_name"
            hint="子女一般随父姓，这里只填名。"
          />
          <div class="field"><label>性别</label><select v-model="childForm.gender"><option value="male">男</option><option value="female">女</option><option value="unknown">未填</option></select></div>
          <div class="field"><label>行第</label><input v-model="childForm.rank" placeholder="如 行一" /></div>
          <div class="field"><label>出生年</label><input v-model.number="childForm.birth_year" type="number" /></div>
        </div>
        <button class="btn" @click="createChild" :disabled="childBusy || !childForm.given_name.trim()">
          {{ childBusy ? '添加中…' : '添加这位子女' }}
        </button>
      </div>

      <template v-if="canEditRelations">
      <p class="muted" style="margin-top:16px">或者把已有的人挂到这人名下：</p>
      <PersonPicker
        v-model="childId"
        :persons="childCandidates"
        :genealogy-id="genealogyId"
        empty-label="选择已有人物作为子女"
      />
      <div class="inline-form">
        <button class="btn" @click="setChild" :disabled="!childId">设置子女</button>
      </div>
      </template>

      <div class="divider"></div>

      <h3>评论</h3>
      <p class="muted">家里人、族人都可以写下对这个人的评价。登录后即可添加。</p>
      <div v-if="comments.length">
        <div v-for="c in comments" :key="c.id" class="eval-item">
          <p>“{{ c.text }}”</p>
          <div class="eval-author">
            {{ c.author_name }}<template v-if="c.relation"> · {{ c.relation }}</template>
            <span>{{ c.source }}</span>
            <button class="btn ghost" style="margin-left: 8px; padding: 2px 10px; font-size: 12px" @click="removeComment(c)">删除</button>
          </div>
        </div>
      </div>
      <p v-else class="muted">还没有评论。</p>
      <div class="field"><label>评论 *</label><textarea v-model="commentForm.text" rows="3" placeholder="写下对这个人的评价"></textarea></div>
      <div class="form-grid">
        <div class="field"><label>与此人关系</label><input v-model="commentForm.relation" placeholder="如 长子、族侄" /></div>
        <div class="field"><label>来源</label><input v-model="commentForm.source" placeholder="如 口述、族谱附记" /></div>
      </div>
      <button class="btn" @click="addComment" :disabled="commentBusy || !commentForm.text.trim()">
        {{ commentBusy ? '提交中…' : '添加评论' }}
      </button>

      <div class="divider"></div>
      <button v-if="canDelete" class="btn danger" @click="remove">删除这条人物</button>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { personApi, genealogyApi } from '../api/index.js';
import { notify, askConfirm, copyId } from '../store.js';
import PersonPicker from '../components/PersonPicker.vue';
import MediaEditor from '../components/MediaEditor.vue';
import PersonNameFields from '../components/PersonNameFields.vue';
import { filledMedia, splitMedia } from '../utils/media.js';
import { givenName, fullName, clanName } from '../utils/personName.js';

const route = useRoute();
const router = useRouter();
const pid = route.params.id;
const person = ref(null);
const candidates = ref([]);
const genealogyName = ref('');
const fatherId = ref('');
const fatherName = ref('');
const childId = ref('');
const children = ref([]); // 当前人物的子女 [{ id, name }]
const childBusy = ref(false);
const childForm = reactive({ surname: '', given_name: '', gender: 'male', rank: '', birth_year: null });
const fatherIds = ref(new Set()); // 当前父亲及其祖先，设为子女会成环
const childIds = ref(new Set()); // 已是子女的人
const descendantIds = ref(new Set()); // 全部后代，设为父亲会成环
const loading = ref(true);
const busy = ref(false);
const message = ref('');
const claimBusy = ref(false);
const claimOwnerName = ref('');
const copiedPid = ref(false);
const myGenealogies = ref([]);
const attachId = ref('');
const attachBusy = ref(false);
const comments = ref([]);
const commentBusy = ref(false);
const commentForm = reactive({ text: '', relation: '', source: '' });
const relatedNames = ref({});
async function copyPid() {
  if (!person.value?.id) return;
  await copyId(person.value.id);
  copiedPid.value = true;
  setTimeout(() => { copiedPid.value = false; }, 1500);
}
const genealogyId = computed(() => person.value?.genealogy_id || '');
const canEdit = ref(true);
const canDelete = ref(true);
const canEditRelations = ref(true);
// 父亲候选排除自己与全部后代（设为父亲会成环）
const fatherCandidates = computed(() =>
  candidates.value.filter((p) => p.id !== pid && !descendantIds.value.has(p.id))
);
// 子女候选排除自己与当前父亲祖先（设为子女会成环）
const childCandidates = computed(() =>
  candidates.value.filter((p) => p.id !== pid && !fatherIds.value.has(p.id))
);
const form = reactive({
  kind: 'relative',
  surname: '', given_name: '', aliasText: '', gender: 'male', rank: '',
  birth_year: null, death_year: null, native_place: '', spouse: '', bio: '', memoir: '',
});
const photos = ref([]);
const videos = ref([]);
const surname = computed(() => form.surname);
const headingName = computed(() => clanName(person.value, !!genealogyId.value) || person.value?.name || '');

async function load() {
  try {
    const r = await personApi.get(pid);
    person.value = r.person;
    canEdit.value = r.can_edit !== false;
    canDelete.value = r.can_delete !== false;
    canEditRelations.value = r.can_edit_relations !== false;
    childForm.surname = r.person.surname || '';
    Object.assign(form, {
      kind: r.person.kind || 'relative',
      surname: r.person.surname || '',
      given_name: givenName(r.person),
      aliasText: (r.person.alias || []).join('，'),
      gender: r.person.gender || 'unknown',
      rank: r.person.rank || '',
      birth_year: r.person.birth_year,
      death_year: r.person.death_year,
      native_place: r.person.native_place || '',
      spouse: r.person.spouse || '',
      bio: r.person.bio || '',
      memoir: r.person.memoir || '',
    });
    const media = splitMedia(r.person.media || []);
    photos.value = media.photos;
    videos.value = media.videos;
    comments.value = r.comments || [];
    let allRels = r.relations || [];
    if (!r.person.genealogy_id) {
      try {
        myGenealogies.value = (await genealogyApi.list()).genealogies || [];
      } catch {
        myGenealogies.value = [];
      }
      const listed = (await personApi.list()).persons || [];
      candidates.value = listed.filter((p) => p.id !== pid && !(p.genealogy_id || ''));
    } else {
      const gr = await genealogyApi.get(r.person.genealogy_id);
      genealogyName.value = gr.genealogy.name;
      const pr = await genealogyApi.persons(r.person.genealogy_id);
      candidates.value = pr.persons.filter((p) => p.id !== pid);
      allRels = (await genealogyApi.relations(r.person.genealogy_id)).relations;
    }
    const names = {};
    candidates.value.forEach((p) => { names[p.id] = genealogyId.value ? givenName(p) : fullName(p); });
    relatedNames.value = names;
    const nameOfLocal = (id) => names[id] || relatedNames.value[id] || id;

    // 父亲（本人 -> 父亲）
    const fatherRel = (r.relations || []).find((x) => x.from === pid && x.type === 'father');
    fatherId.value = fatherRel ? fatherRel.to : '';
    fatherName.value = fatherRel ? nameOfLocal(fatherRel.to) : '';

    // 子女（本人 -> 子女，type=son）
    children.value = (r.relations || [])
      .filter((x) => x.from === pid && x.type === 'son')
      .map((x) => ({ id: x.to, name: nameOfLocal(x.to) }));
    childIds.value = new Set(children.value.map((c) => c.id));
    const descendants = new Set();
    const walk = (id) => {
      allRels.filter((x) => x.from === id && x.type === 'son').forEach((rel) => {
        if (!descendants.has(rel.to)) {
          descendants.add(rel.to);
          walk(rel.to);
        }
      });
    };
    walk(pid);
    descendantIds.value = descendants;

    // 向上追溯父系祖先，设为子女的任何一环都会成环
    const ancestors = new Set();
    let cur = fatherRel ? fatherRel.to : null;
    while (cur && !ancestors.has(cur)) {
      ancestors.add(cur);
      const rel = allRels.find((x) => x.from === cur && x.type === 'father');
      cur = rel ? rel.to : null;
    }
    fatherIds.value = ancestors;
  } catch (err) {
    message.value = err.message;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function payload() {
  const out = {
    kind: form.kind,
    surname: form.surname.trim(),
    given_name: form.given_name.trim(),
    gender: form.gender,
    alias: form.aliasText.split(/[,，、]/).map((s) => s.trim()).filter(Boolean),
    bio: form.bio,
    memoir: form.memoir,
  };
  ['rank', 'native_place', 'spouse'].forEach((k) => { if (form[k]) out[k] = form[k]; });
  if (form.birth_year !== '' && form.birth_year !== null) out.birth_year = Number(form.birth_year);
  if (form.death_year !== '' && form.death_year !== null) out.death_year = Number(form.death_year);
  out.media = [...filledMedia(photos.value, 'photo'), ...filledMedia(videos.value, 'video')];
  return out;
}

async function save() {
  message.value = '';
  if (!form.surname.trim() || !form.given_name.trim()) {
    message.value = '请分别填写姓和名。';
    notify('请分别填写姓和名。', 'error');
    return;
  }
  busy.value = true;
  try {
    const r = await personApi.update(pid, payload());
    if (r.person) person.value = r.person;
    message.value = '修改成功';
    notify('修改成功');
  } catch (err) {
    message.value = err.message;
    notify('保存失败：' + err.message, 'error');
  } finally {
    busy.value = false;
  }
}

async function setFather() {
  message.value = '';
  try {
    const r = await personApi.setFather(pid, fatherId.value);
    fatherName.value = genealogyId.value ? (r.father_given_name || r.father_name) : r.father_name;
    message.value = '父子关系已更新';
    notify('父子关系已更新');
  } catch (err) {
    message.value = err.message;
    notify('操作失败：' + err.message, 'error');
  }
}

async function clearFather() {
  message.value = '';
  try {
    await personApi.clearFather(pid);
    fatherId.value = '';
    fatherName.value = '';
    fatherIds.value = new Set();
    message.value = '已清除父亲';
    notify('已清除父亲');
  } catch (err) {
    message.value = err.message;
    notify('操作失败：' + err.message, 'error');
  }
}

async function createChild() {
  const given = childForm.given_name.trim();
  if (!given) return;
  childBusy.value = true;
  message.value = '';
  try {
    const payload = {
      surname: (childForm.surname || form.surname).trim(),
      given_name: given,
      gender: childForm.gender,
    };
    if (childForm.rank) payload.rank = childForm.rank;
    if (childForm.birth_year !== null && childForm.birth_year !== '') {
      payload.birth_year = Number(childForm.birth_year);
    }
    const r = await personApi.addChild(pid, payload);
    notify('已添加子女「' + fullName(r.person) + '」，父子关系已连上');
    childForm.given_name = '';
    childForm.rank = '';
    childForm.birth_year = null;
    childForm.gender = 'male';
    await load();
  } catch (err) {
    message.value = err.message;
    notify('添加子女失败：' + err.message, 'error');
  } finally {
    childBusy.value = false;
  }
}

async function setChild() {
  message.value = '';
  const cid = childId.value;
  const name = nameOf(cid);
  try {
    await personApi.setChild(pid, cid);
    children.value.push({ id: cid, name });
    childIds.value = new Set([...childIds.value, cid]);
    childId.value = '';
    message.value = '已设置子女：' + name;
    notify('已设置子女：' + name);
  } catch (err) {
    message.value = err.message;
    notify('操作失败：' + err.message, 'error');
  }
}

async function removeChild(c) {
  if (!await askConfirm('把「' + c.name + '」从子女里移除？只是解除父子关系，不删除这个人。')) return;
  message.value = '';
  try {
    await personApi.removeChild(c.id);
    children.value = children.value.filter((x) => x.id !== c.id);
    childIds.value = new Set([...childIds.value].filter((id) => id !== c.id));
    message.value = '已移除子女：' + c.name;
    notify('已移除子女：' + c.name);
  } catch (err) {
    message.value = err.message;
    notify('操作失败：' + err.message, 'error');
  }
}

function nameOf(id) {
  const hit = candidates.value.find((p) => p.id === id);
  if (hit) return genealogyId.value ? givenName(hit) : fullName(hit);
  return relatedNames.value[id] || id;
}

async function addComment() {
  const text = commentForm.text.trim();
  if (!text) return;
  commentBusy.value = true;
  message.value = '';
  try {
    const r = await personApi.addComment(pid, {
      text,
      relation: commentForm.relation.trim(),
      source: commentForm.source.trim(),
    });
    comments.value = [r.comment, ...comments.value];
    commentForm.text = '';
    commentForm.relation = '';
    commentForm.source = '';
    notify('评论已添加');
  } catch (err) {
    message.value = err.message;
    notify('评论失败：' + err.message, 'error');
  } finally {
    commentBusy.value = false;
  }
}

async function removeComment(c) {
  if (!await askConfirm('删除这条评论？')) return;
  try {
    await personApi.removeComment(pid, c.id);
    comments.value = comments.value.filter((x) => x.id !== c.id);
    notify('评论已删除');
  } catch (err) {
    notify('删除失败：' + err.message, 'error');
  }
}

async function claimPerson() {
  if (!await askConfirm('申请认领这条人物？提交后等谱管理员同意。')) return;
  claimBusy.value = true;
  try {
    const r = await personApi.claim(pid);
    notify(r.message || '认领申请已提交');
  } catch (err) {
    notify('申请失败：' + err.message, 'error');
  } finally {
    claimBusy.value = false;
  }
}

async function publish() {
  message.value = '';
  try {
    const r = await personApi.publish(pid);
    person.value = r.person;
    notify('人物已发布到前台');
  } catch (err) {
    message.value = err.message;
    notify('发布失败：' + err.message, 'error');
  }
}

async function attach() {
  if (!attachId.value) return;
  attachBusy.value = true;
  message.value = '';
  try {
    await personApi.attach(pid, attachId.value);
    notify('已挂进谱书');
    await load();
  } catch (err) {
    message.value = err.message;
    notify('挂谱失败：' + err.message, 'error');
  } finally {
    attachBusy.value = false;
  }
}

async function remove() {
  if (!await askConfirm('确定删除这条人物？相关亲属关系和来源也会一起删掉。')) return;
  try {
    await personApi.remove(pid);
    notify('人物已删除');
    router.push(genealogyId.value ? '/genealogies/' + genealogyId.value : '/people');
  } catch (err) {
    message.value = err.message;
  }
}
</script>
