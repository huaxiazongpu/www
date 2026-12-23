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
          <template v-if="store.user">
            <router-link to="/start" active-class="active">开始修谱</router-link>
            <router-link to="/halls" active-class="active">我的祠堂</router-link>
            <router-link to="/people" active-class="active">我的人物</router-link>
            <router-link to="/genealogies" active-class="active">我的谱书</router-link>
            <router-link to="/me" active-class="active">个人中心</router-link>
          </template>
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
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { store, dismissToast, confirmState, answerConfirm } from './store.js';
import { authApi, getToken, setToken } from './api/index.js';

const route = useRoute();
const isWide = computed(() => route.path.startsWith('/view/su/') || route.path.startsWith('/view/person/'));
const isNarrow = computed(() => route.path === '/about');
const isAuthPage = computed(() => route.path === '/login' || route.path === '/register');

onMounted(async () => {
  if (!getToken()) return;
  try {
    store.user = (await authApi.me()).user;
  } catch {
    setToken(null);
    store.user = null;
  }
});
</script>
