<template>
  <div class="app">
    <header class="site-header">
      <div class="header-inner">
        <router-link to="/" class="brand" exact-active-class="active">
          <span class="brand-seal">谱</span>
          <span class="brand-text"><strong>华夏总谱</strong><span>修谱工作台 · 动态数据</span></span>
        </router-link>
        <nav class="site-nav">
          <router-link to="/" exact-active-class="active">首页</router-link>
          <router-link to="/view/hall" active-class="active">祠堂</router-link>
          <router-link to="/links" active-class="active">族谱网站</router-link>
          <router-link to="/about" active-class="active">关于</router-link>
          <div v-if="store.user" class="nav-menu" ref="menuRoot">
            <button
              type="button"
              class="nav-menu-btn"
              :class="{ active: isWorkbench }"
              :aria-expanded="menuOpen ? 'true' : 'false'"
              aria-haspopup="true"
              @click="menuOpen = !menuOpen"
            >
              个人中心
              <span class="nav-caret" aria-hidden="true">▾</span>
            </button>
            <div v-if="menuOpen" class="nav-dropdown" role="menu">
              <router-link
                v-for="item in workbenchLinks"
                :key="item.to"
                :to="item.to"
                role="menuitem"
                :class="{ active: isWorkbenchLink(item.to) }"
                @click="menuOpen = false"
              >{{ item.label }}</router-link>
            </div>
          </div>
          <router-link v-else to="/login" :class="{ active: isAuthPage }">登录</router-link>
        </nav>
      </div>
    </header>

    <main class="wrap" :class="{ 'wrap-wide': isWide, 'wrap-narrow': isNarrow }"><router-view /></main>

    <div v-if="store.toast" class="toast" :class="'toast-' + store.toast.type" role="status">
      <span class="toast-mark">{{ store.toast.type === 'success' ? '✓' : '!' }}</span>
      <span>{{ store.toast.text }}</span>
      <button class="toast-close" @click="dismissToast" aria-label="关闭">×</button>
    </div>

    <div v-if="confirmState.open" class="modal-mask" @click.self="answerConfirm(false)">
      <div class="modal">
        <h3>请确认</h3>
        <p>{{ confirmState.text }}</p>
        <div class="modal-actions">
          <button class="btn ghost" @click="answerConfirm(false)">取消</button>
          <button class="btn" @click="answerConfirm(true)">确定</button>
        </div>
      </div>
    </div>

    <footer class="site-footer">华夏总谱 · 各姓氏宗谱 · <router-link to="/links">族谱网站</router-link></footer>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { store, dismissToast, confirmState, answerConfirm } from './store.js';
import { authApi, getToken, setToken } from './api/index.js';

const route = useRoute();
const isWide = computed(() => route.path.startsWith('/view/su/') || route.path.startsWith('/view/person/'));
const isNarrow = computed(() => route.path === '/about');
const isAuthPage = computed(() => route.path === '/login' || route.path === '/register');
const menuOpen = ref(false);
const menuRoot = ref(null);
const workbenchLinks = [
  { to: '/me', label: '个人中心' },
  { to: '/start', label: '开始修谱' },
  { to: '/halls', label: '我的祠堂' },
  { to: '/people', label: '我的人物' },
  { to: '/genealogies', label: '我的谱书' },
  { to: '/messages', label: '私信' },
];
const isWorkbench = computed(() => workbenchLinks.some((item) => isWorkbenchLink(item.to)));

function isWorkbenchLink(to) {
  if (to === '/me') return route.path === '/me';
  if (to === '/start') return route.path === '/start';
  if (to === '/halls') return route.path === '/halls' || route.path.startsWith('/halls/');
  if (to === '/people') return route.path === '/people' || route.path.startsWith('/people/') || route.path.startsWith('/persons/');
  if (to === '/genealogies') return route.path === '/genealogies' || route.path.startsWith('/genealogies/');
  if (to === '/messages') return route.path === '/messages' || route.path.startsWith('/messages/');
  return route.path === to;
}

function onDocClick(e) {
  if (!menuOpen.value) return;
  if (menuRoot.value && !menuRoot.value.contains(e.target)) menuOpen.value = false;
}

function onKeydown(e) {
  if (e.key === 'Escape') menuOpen.value = false;
}

watch(() => route.fullPath, () => { menuOpen.value = false; });

onMounted(async () => {
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKeydown);
  if (!getToken()) return;
  try {
    store.user = (await authApi.me()).user;
  } catch {
    setToken(null);
    store.user = null;
  }
});

onUnmounted(() => {
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onKeydown);
});
</script>
