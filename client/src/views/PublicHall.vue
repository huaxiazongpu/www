<template>
  <div class="hall-page">
    <div class="crumb">
      <router-link to="/">首页</router-link><span class="sep">›</span>
      <router-link to="/view/hall">祠堂</router-link><span class="sep">›</span>
      {{ hall?.name || '祠堂' }}
    </div>

    <div v-if="loading" class="muted">加载中…</div>
    <div v-else-if="error" class="alert">{{ error }}</div>
    <template v-else-if="hall">
      <section class="hero hall-hero">
        <span class="hall-seal">祠</span>
        <div>
          <h1>{{ hall.name }}</h1>
          <p>{{ [hall.hall_name, hall.place, hall.founded].filter(Boolean).join(' · ') }}</p>
        </div>
      </section>

      <section v-if="photos.length || videos.length" class="card pad" style="margin-bottom: 24px">
        <h2 class="section-title">祠堂照片与影像</h2>
        <div class="hall-photo-grid">
          <figure v-for="photo in photos" :key="photo.src + photo.title" class="hall-photo">
            <img :src="photo.src" :alt="photo.title" @click="preview = photo.src" />
            <figcaption><b>{{ photo.title }}</b><span>{{ photo.note }}</span></figcaption>
          </figure>
          <figure v-for="video in videos" :key="video.src + video.title" class="hall-photo">
            <video :src="video.src" :poster="video.poster" controls preload="none"></video>
            <figcaption><b>{{ video.title }}</b><span>{{ video.note }}</span></figcaption>
          </figure>
        </div>
      </section>

      <section class="card pad" style="margin-bottom: 24px">
        <h2 class="section-title">修谱记录与档案</h2>
        <ol v-if="revisions.length" class="hall-timeline">
          <li v-for="(r, i) in revisions" :key="i">
            <span class="hall-year">{{ r.year || r.edition }}</span>
            <div>
              <b>{{ r.edition }}<template v-if="r.editor"> · {{ r.editor }}</template></b>
              <RichHtml :content="r.note" @preview="preview = $event" />
              <ul v-if="filesOf(r).length" class="hall-pdfs">
                <li v-for="(file, j) in filesOf(r)" :key="j">
                  <a class="inline-link" :href="file.pdf" target="_blank" rel="noopener">{{ file.title || file.filename || '打开谱书 PDF' }}</a>
                </li>
              </ul>
            </div>
          </li>
        </ol>
        <p v-else class="muted">这座祠堂还没有登记历次修谱记录。</p>
      </section>

      <section class="card pad" style="margin-bottom: 24px">
        <h2 class="section-title">祠堂说明</h2>
        <p v-for="(para, i) in intro" :key="i" class="hall-intro">{{ para }}</p>
        <p v-if="!intro.length" class="muted">这座祠堂还没有填写说明。</p>
        <table class="meta-table" style="margin-top: 16px">
          <tr v-if="hall.hall_name"><th>堂号</th><td>{{ hall.hall_name }}</td></tr>
          <tr v-if="hall.place"><th>所在</th><td>{{ hall.place }}</td></tr>
          <tr v-if="hall.founded"><th>始建</th><td>{{ hall.founded }}</td></tr>
          <tr v-if="genealogy"><th>所依谱书</th><td>{{ genealogy.name }}</td></tr>
        </table>
        <div class="hall-links">
          <router-link v-if="genealogy" :to="'/view/genealogy/' + genealogy.id" class="btn btn-sm">看这部的谱</router-link>
          <router-link to="/view/hall" class="btn btn-sm ghost">全部祠堂</router-link>
        </div>
      </section>

      <div v-if="events.length || news.length" class="hall-cols">
        <section v-if="events.length" class="card pad">
          <h2 class="section-title">大事记</h2>
          <ol class="hall-timeline">
            <li v-for="(e, i) in events" :key="i">
              <span class="hall-year">{{ e.year }}</span>
              <div><b>{{ e.title }}</b><RichHtml :content="e.detail" @preview="preview = $event" /></div>
            </li>
          </ol>
        </section>

        <section v-if="news.length" class="card pad">
          <h2 class="section-title">祠堂新闻</h2>
          <div v-for="(n, i) in news" :key="i" class="hall-news">
            <div class="hall-news-meta"><span v-if="n.tag" class="tag tag-red">{{ n.tag }}</span><time>{{ n.date }}</time></div>
            <h3>{{ n.title }}</h3>
            <RichHtml :content="n.summary" @preview="preview = $event" />
          </div>
        </section>
      </div>
    </template>

    <div class="lightbox" :class="{ show: !!preview }" @click="preview = ''">
      <img v-if="preview" :src="preview" alt="照片放大" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { publicApi } from '../api/index.js';
import { introParagraphs, revisionFiles } from '../utils/media.js';
import RichHtml from '../components/RichHtml.vue';

const route = useRoute();
const hall = ref(null);
const genealogy = ref(null);
const loading = ref(true);
const error = ref('');
const preview = ref('');

const photos = computed(() => hall.value?.photos || []);
const videos = computed(() => hall.value?.videos || []);
const events = computed(() => hall.value?.events || []);
const news = computed(() => hall.value?.news || []);
const revisions = computed(() => hall.value?.revisions || []);
const intro = computed(() => introParagraphs(hall.value?.intro));

function filesOf(revision) {
  return revisionFiles(revision).filter((file) => file.pdf);
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const id = route.params.id;
    if (!id) {
      const list = await publicApi.halls();
      const first = (list.halls || [])[0];
      if (!first) {
        hall.value = null;
        error.value = '还没有公开的祠堂';
        return;
      }
      const d = await publicApi.hall(first.id);
      hall.value = d.hall;
      genealogy.value = d.genealogy;
      return;
    }
    const d = await publicApi.hall(id);
    hall.value = d.hall;
    genealogy.value = d.genealogy;
  } catch (err) {
    error.value = err.message;
    hall.value = null;
  } finally {
    loading.value = false;
  }
}

onMounted(load);
watch(() => route.params.id, load);
</script>
