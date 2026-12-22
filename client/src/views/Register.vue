<template>
  <div class="auth-wrap">
    <div class="auth-card">
      <AuthTabs current="register" />
      <h1>注册账号</h1>
      <p class="sub">注册后可以新建祠堂和谱书。名称、说明、照片和影像都可以自己填写。</p>

      <div v-if="error" class="alert">
        {{ error }}
        <ul v-if="details">
          <li v-for="(value, key) in details" :key="key">
            {{ key }}：{{ Array.isArray(value) ? value.join('，') : value }}
          </li>
        </ul>
      </div>

      <form @submit.prevent="submit">
        <div class="field">
          <label>用户名 *</label>
          <input v-model="form.username" autocomplete="username" placeholder="2–30 字，中英文、数字、下划线" />
        </div>
        <div class="field">
          <label>邮箱（选填）</label>
          <input v-model="form.email" type="email" autocomplete="email" placeholder="也可留空，之后用用户名登录" />
        </div>
        <div class="field">
          <label>显示名（选填）</label>
          <input v-model="form.display_name" placeholder="默认同用户名" />
        </div>
        <div class="field">
          <label>密码 *</label>
          <input v-model="form.password" type="password" autocomplete="new-password" placeholder="至少 8 位" />
          <div class="hint">密码用加盐哈希存储，服务器不保存明文。</div>
        </div>
        <div class="field">
          <label>确认密码 *</label>
          <input v-model="form.confirm" type="password" autocomplete="new-password" />
        </div>
        <button class="btn" type="submit" :disabled="busy">{{ busy ? '提交中…' : '注册并登录' }}</button>
      </form>

      <div class="auth-foot">已有账号？<router-link :to="loginTo">去登录</router-link></div>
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
const form = reactive({ username: '', email: '', display_name: '', password: '', confirm: '' });
const loginTo = computed(() => {
  const redirect = route.query.redirect;
  return typeof redirect === 'string' && redirect.startsWith('/')
    ? { path: '/login', query: { redirect } }
    : '/login';
});
const busy = ref(false);
const error = ref('');
const details = ref(null);

async function submit() {
  error.value = '';
  details.value = null;
  if (form.password !== form.confirm) {
    error.value = '两次密码不一致';
    return;
  }
  if (form.password.length < 8) {
    error.value = '密码至少 8 位';
    return;
  }
  busy.value = true;
  try {
    const payload = { username: form.username, password: form.password };
    if (form.email) payload.email = form.email;
    if (form.display_name) payload.display_name = form.display_name;
    const r = await authApi.register(payload);
    setToken(r.token);
    store.user = r.user;
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/start';
    router.push(redirect);
  } catch (err) {
    error.value = err.message;
    details.value = err.details;
  } finally {
    busy.value = false;
  }
}
</script>
