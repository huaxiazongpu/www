<template>
  <form class="hall-manage" @submit.prevent="$emit('submit')">
    <nav class="hall-manage-nav" aria-label="祠堂内容">
      <button
        v-for="item in sections"
        :key="item.id"
        type="button"
        :class="{ on: section === item.id }"
        @click="section = item.id"
      >
        <span>{{ item.label }}</span>
        <small v-if="item.count !== null">{{ item.count }}</small>
      </button>
    </nav>

    <div class="hall-manage-body">
      <section v-show="section === 'basic'" class="hall-manage-section">
        <div class="media-editor-head">
          <h3>基本信息</h3>
        </div>
        <p class="hint">名称、堂号、所在和说明会出现在公开祠堂页。</p>
        <div class="form-grid">
          <div class="field">
            <label>祠堂名称 *</label>
            <input v-model="form.name" placeholder="如 怀宁何氏宗祠" />
          </div>
          <div class="field">
            <label>堂号</label>
            <input v-model="form.hall_name" placeholder="如 敦本堂" />
          </div>
          <div class="field">
            <label>所在</label>
            <input v-model="form.place" placeholder="如 安徽怀宁 · 何家渡" />
          </div>
          <div class="field">
            <label>始建</label>
            <input v-model="form.founded" placeholder="如 清乾隆年间立祠" />
          </div>
        </div>
        <div class="field">
          <label>关联谱书（选填）</label>
          <select v-model="form.genealogy_id">
            <option value="">暂不关联</option>
            <option v-for="g in genealogies" :key="g.id" :value="g.id">{{ g.name }}</option>
          </select>
        </div>
        <div class="field">
          <label>祠堂说明</label>
          <textarea v-model="form.intro" rows="8" placeholder="可以分段写。空一行就是新的一段。"></textarea>
        </div>
      </section>

      <div v-show="section === 'photos'">
        <MediaEditor
          v-model="form.photos"
          kind="photo"
          title="祠堂照片"
          add-label="添加照片"
          hint="照片会按公开页的格子展示。"
          :surname="surname"
        />
      </div>
      <div v-show="section === 'videos'">
        <MediaEditor
          v-model="form.videos"
          kind="video"
          title="祠堂影像"
          add-label="添加视频"
          hint="影像会按公开页的格子展示。"
          :surname="surname"
        />
      </div>
      <div v-show="section === 'revisions'">
        <RevisionEditor v-model="form.revisions" :surname="surname" />
      </div>
      <div v-show="section === 'events'">
        <EventEditor v-model="form.events" :surname="surname" />
      </div>
      <div v-show="section === 'news'">
        <NewsEditor v-model="form.news" :surname="surname" />
      </div>

      <div class="hall-manage-save">
        <slot />
      </div>
    </div>
  </form>
</template>

<script setup>
import { computed, ref } from 'vue';
import MediaEditor from './MediaEditor.vue';
import RevisionEditor from './RevisionEditor.vue';
import EventEditor from './EventEditor.vue';
import NewsEditor from './NewsEditor.vue';
import { surnameFromName } from '../utils/surname.js';

const props = defineProps({
  form: { type: Object, required: true },
  genealogies: { type: Array, default: () => [] },
});
defineEmits(['submit']);

const section = ref('basic');
const surname = computed(() => surnameFromName(props.form.name));
const sections = computed(() => [
  { id: 'basic', label: '基本信息', count: null },
  { id: 'photos', label: '照片', count: (props.form.photos || []).length },
  { id: 'videos', label: '影像', count: (props.form.videos || []).length },
  { id: 'revisions', label: '修谱记录', count: (props.form.revisions || []).length },
  { id: 'events', label: '大事记', count: (props.form.events || []).length },
  { id: 'news', label: '新闻', count: (props.form.news || []).length },
]);
</script>
