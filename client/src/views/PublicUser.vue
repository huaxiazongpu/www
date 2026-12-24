<template>
  <div class="profile">
    <div v-if="loading" class="muted">加载中…</div>
    <div v-else-if="error" class="alert">{{ error }}</div>
    <template v-else-if="user">
      <aside class="profile-side">
        <div class="avatar">{{ (user.display_name || user.username || '谱').slice(0, 1) }}</div>
        <h2>{{ user.display_name || user.username }}</h2>
        <p class="muted small">@{{ user.username }}</p>
        <div class="merit-badge">功德 {{ user.merit_points || 0 }}</div>
        <div class="follow-stats">
          <span>关注 {{ following }}</span>
          <span>粉丝 {{ followers }}</span>
        </div>
        <div v-if="store.user && !isSelf" class="user-actions">
          <button class="btn" type="button" :disabled="busy" @click="toggleFollow">
            {{ isFollowing ? '已关注' : '关注' }}
          </button>
          <router-link class="btn ghost" :to="'/messages/' + user.id">私信</router-link>
        </div>
        <p v-else-if="!store.user" class="small muted" style="margin-top:14px">
          登录后可以关注或发私信。<router-link to="/login" class="inline-link">去登录</router-link>
        </p>
        <router-link v-else class="btn ghost" to="/me" style="margin-top:14px">回到个人中心</router-link>
      </aside>
      <section class="profile-main">
        <h3>公开资料</h3>
        <div class="info-row"><span class="k">显示名</span><span class="v">{{ user.display_name || user.username }}</span></div>
        <div class="info-row"><span class="k">用户名</span><span class="v">{{ user.username }}</span></div>
        <div class="info-row"><span class="k">功德积分</span><span class="v">{{ user.merit_points || 0 }}</span></div>
        <p class="muted" style="margin-top:16px">创建祠堂、录入人物、发布谱书、上传修谱档案，都会增加功德积分。</p>
      </section>
    </template>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { publicApi, userApi } from '../api/index.js';
import { store, notify } from '../store.js';

const route = useRoute();
const user = ref(null);
const followers = ref(0);
const following = ref(0);
const isFollowing = ref(false);
const isSelf = ref(false);
const loading = ref(true);
const error = ref('');
const busy = ref(false);

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const d = await publicApi.user(route.params.id);
    user.value = d.user;
    followers.value = d.followers || 0;
    following.value = d.following || 0;
    isFollowing.value = Boolean(d.is_following);
    isSelf.value = Boolean(d.is_self);
  } catch (err) {
    user.value = null;
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function toggleFollow() {
  if (!user.value) return;
  busy.value = true;
  try {
    if (isFollowing.value) {
      await userApi.unfollow(user.value.id);
      isFollowing.value = false;
      followers.value = Math.max(0, followers.value - 1);
      notify('已取消关注');
    } else {
      await userApi.follow(user.value.id);
      isFollowing.value = true;
      followers.value += 1;
      notify('已关注');
    }
  } catch (err) {
    notify(err.message, 'error');
  } finally {
    busy.value = false;
  }
}

onMounted(load);
watch(() => route.params.id, load);
</script>
