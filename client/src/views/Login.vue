<template>
  <div class="auth-wrap">
    <div class="auth-card">
      <AuthTabs current="login" />
      <h1>登录</h1>
      <p class="sub">用用户名或邮箱登录，继续编辑你的谱。演示账号：演示族长 / Demo123456</p>

      <div v-if="error" class="alert">{{ error }}</div>

      <form @submit.prevent="submit">
        <div class="field">
          <label>用户名或邮箱</label>
          <input v-model="form.account" autocomplete="username" placeholder="用户名或注册时填的邮箱" />
        </div>
        <div class="field">
          <label>密码</label>
          <input v-model="form.password" type="password" autocomplete="current-password" />
        </div>
        <button class="btn" type="submit" :disabled="busy">{{ busy ? '登录中…' : '登录' }}</button>
      </form>

      <div class="auth-foot">还没有账号？<router-link :to="registerTo">注册一个</router-link></div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { authApi, setToken } from '../api/index.js';
import { store } from '../store.js';
import AuthTabs from '../components/AuthTabs.vue';

const route = useRoute();
const router = useRouter();
const form = reactive({ account: '', password: '' });
const registerTo = computed(() => {
  const redirect = route.query.redirect;
  return typeof redirect === 'string' && redirect.startsWith('/')
    ? { path: '/register', query: { redirect } }
    : '/register';
});
const busy = ref(false);
const error = ref('');

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    const r = await authApi.login({ account: form.account, password: form.password });
    setToken(r.token);
    store.user = r.user;
    router.push(route.query.redirect || '/start');
  } catch (err) {
    error.value = err.message;
  } finally {
    busy.value = false;
  }
}
</script>
