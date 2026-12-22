<template>
  <nav class="auth-tabs" aria-label="登录或注册">
    <router-link :to="loginTo" :class="{ on: current === 'login' }">登录</router-link>
    <router-link :to="registerTo" :class="{ on: current === 'register' }">注册</router-link>
  </nav>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';

defineProps({
  current: { type: String, required: true },
});

const route = useRoute();
const redirect = computed(() => {
  const value = route.query.redirect;
  return typeof value === 'string' && value.startsWith('/') ? value : '';
});
const loginTo = computed(() => (redirect.value ? { path: '/login', query: { redirect: redirect.value } } : '/login'));
const registerTo = computed(() => (redirect.value ? { path: '/register', query: { redirect: redirect.value } } : '/register'));
</script>
