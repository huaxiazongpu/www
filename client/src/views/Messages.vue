<template>
  <div class="messages-page">
    <div class="page-head">
      <div>
        <h1>私信</h1>
        <p class="sub">关注之后也可以直接给对方写信。点左边会话即可查看往来。</p>
      </div>
    </div>
    <div v-if="error" class="alert">{{ error }}</div>
    <div class="messages-layout">
      <aside class="card pad messages-list">
        <h2 class="section-title">会话</h2>
        <p v-if="loadingThreads" class="muted">加载中…</p>
        <p v-else-if="!threads.length" class="muted">还没有私信。到对方的公开页点「私信」即可开始。</p>
        <button
          v-for="t in threads"
          :key="t.user_id"
          type="button"
          class="thread-item"
          :class="{ on: currentId === t.user_id }"
          @click="openThread(t.user_id)"
        >
          <span class="dm-avatar" aria-hidden="true">{{ initialOf(t.user) }}</span>
          <strong>{{ t.user.display_name || t.user.username }}</strong>
          <span class="thread-preview">{{ lastPreview(t) }}</span>
          <em v-if="t.unread">{{ t.unread }}</em>
        </button>
      </aside>
      <section class="card pad messages-thread">
        <template v-if="currentUser">
          <div class="thread-head">
            <router-link class="thread-peer" :to="'/view/user/' + currentUser.id">
              <span class="dm-avatar">{{ initialOf(currentUser) }}</span>
              <h2 class="section-title">{{ currentUser.display_name || currentUser.username }}</h2>
            </router-link>
            <router-link class="inline-link" :to="'/view/user/' + currentUser.id">看公开页</router-link>
          </div>
          <div class="thread-body">
            <p v-if="loadingThread" class="muted">加载中…</p>
            <p v-else-if="!messages.length" class="muted">还没有往来，先写一句问候。</p>
            <div
              v-for="m in messages"
              :key="m.id"
              class="bubble-row"
              :class="{ mine: m.from_id === store.user?.id }"
            >
              <router-link
                class="dm-avatar"
                :to="'/view/user/' + senderId(m)"
                :title="senderName(m)"
              >{{ initialOfName(senderName(m)) }}</router-link>
              <div class="bubble" :class="{ mine: m.from_id === store.user?.id }">
                <div class="bubble-meta">
                  <router-link class="bubble-sender" :to="'/view/user/' + senderId(m)">{{ senderName(m) }}</router-link>
                  <time>{{ formatTime(m.created_at) }}</time>
                </div>
                <p>{{ m.text }}</p>
              </div>
            </div>
          </div>
          <form class="thread-form" @submit.prevent="send">
            <label class="thread-form-label" for="dm-draft">写下私信</label>
            <textarea
              id="dm-draft"
              v-model="draft"
              rows="3"
              maxlength="2000"
              placeholder="写下要发给对方的话"
            ></textarea>
            <div class="thread-form-bar">
              <span class="hint">{{ draft.trim().length }}/2000</span>
              <button class="btn" type="submit" :disabled="sending || !draft.trim()">{{ sending ? '发送中…' : '发送' }}</button>
            </div>
          </form>
        </template>
        <p v-else class="muted">从左边选一位，或从用户公开页点「私信」。</p>
      </section>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { messageApi } from '../api/index.js';
import { store, notify } from '../store.js';

const route = useRoute();
const router = useRouter();
const threads = ref([]);
const messages = ref([]);
const currentUser = ref(null);
const currentId = ref('');
const draft = ref('');
const error = ref('');
const loadingThreads = ref(true);
const loadingThread = ref(false);
const sending = ref(false);

function formatTime(v) {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString('zh-CN');
}

function myName() {
  return store.user?.display_name || store.user?.username || '我';
}

function otherName() {
  return currentUser.value?.display_name || currentUser.value?.username || '对方';
}

function senderName(m) {
  return m.from_id === store.user?.id ? myName() : otherName();
}

function senderId(m) {
  return m.from_id === store.user?.id ? store.user.id : (currentUser.value?.id || m.from_id);
}

function initialOfName(name) {
  return String(name || '谱').slice(0, 1);
}

function initialOf(user) {
  return initialOfName(user?.display_name || user?.username);
}

function lastPreview(t) {
  const text = t.last?.text || '';
  if (!text) return '';
  const who = t.last?.from_id === store.user?.id ? myName() : (t.user?.display_name || t.user?.username || '对方');
  return who + '：' + text;
}

async function loadThreads() {
  loadingThreads.value = true;
  try {
    const r = await messageApi.threads();
    threads.value = r.threads || [];
  } catch (err) {
    error.value = err.message;
  } finally {
    loadingThreads.value = false;
  }
}

async function openThread(userId) {
  if (!userId) return;
  currentId.value = userId;
  loadingThread.value = true;
  try {
    const r = await messageApi.thread(userId);
    currentUser.value = r.user;
    messages.value = r.messages || [];
    if (route.params.userId !== userId) {
      router.replace('/messages/' + userId);
    }
    await loadThreads();
  } catch (err) {
    notify(err.message, 'error');
  } finally {
    loadingThread.value = false;
  }
}

async function send() {
  if (!currentId.value || !draft.value.trim()) return;
  sending.value = true;
  try {
    const r = await messageApi.send(currentId.value, draft.value.trim());
    messages.value = [...messages.value, r.message];
    draft.value = '';
    await loadThreads();
  } catch (err) {
    notify('发送失败：' + err.message, 'error');
  } finally {
    sending.value = false;
  }
}

onMounted(async () => {
  await loadThreads();
  if (route.params.userId) await openThread(route.params.userId);
});

watch(() => route.params.userId, (id) => {
  if (id && id !== currentId.value) openThread(id);
});
</script>
