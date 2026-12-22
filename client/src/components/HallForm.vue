<template>
  <form @submit.prevent="$emit('submit')">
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
      <textarea v-model="form.intro" rows="6" placeholder="可以分段写。空一行就是新的一段。"></textarea>
    </div>

    <MediaEditor
      v-model="form.photos"
      kind="photo"
      title="祠堂照片"
      add-label="添加照片"
      hint="每张照片都可以手写地址、标题和说明，也可以从本机上传。上传后按姓存进 uploads 目录。"
      :surname="surname"
    />
    <MediaEditor
      v-model="form.videos"
      kind="video"
      title="祠堂影像"
      add-label="添加视频"
      hint="视频地址、封面、标题和说明都可以手写，也可以从本机上传。上传后按姓存进 uploads 目录。"
      :surname="surname"
    />

    <div class="media-editor">
      <div class="media-editor-head">
        <h3>大事记</h3>
        <button type="button" class="btn ghost btn-sm" @click="form.events.push({ year: '', title: '', detail: '' })">添加一条</button>
      </div>
      <div v-for="(e, i) in form.events" :key="'e' + i" class="plain-row">
        <div class="form-grid">
          <div class="field"><label>年份</label><input v-model="e.year" placeholder="如 1772" /></div>
          <div class="field"><label>标题</label><input v-model="e.title" /></div>
        </div>
        <div class="field"><label>详情</label><input v-model="e.detail" /></div>
        <button type="button" class="btn ghost btn-sm" @click="form.events.splice(i, 1)">去掉</button>
      </div>
    </div>

    <div class="media-editor">
      <div class="media-editor-head">
        <h3>祠堂新闻</h3>
        <button type="button" class="btn ghost btn-sm" @click="form.news.push({ date: '', tag: '', title: '', summary: '' })">添加一条</button>
      </div>
      <div v-for="(n, i) in form.news" :key="'n' + i" class="plain-row">
        <div class="form-grid">
          <div class="field"><label>日期</label><input v-model="n.date" placeholder="如 2026-12-10" /></div>
          <div class="field"><label>标签</label><input v-model="n.tag" placeholder="如 修谱" /></div>
        </div>
        <div class="field"><label>标题</label><input v-model="n.title" /></div>
        <div class="field"><label>摘要</label><textarea v-model="n.summary" rows="2"></textarea></div>
        <button type="button" class="btn ghost btn-sm" @click="form.news.splice(i, 1)">去掉</button>
      </div>
    </div>

    <slot />
  </form>
</template>

<script setup>
import { computed } from 'vue';
import MediaEditor from './MediaEditor.vue';
import { surnameFromName } from '../utils/surname.js';

const props = defineProps({
  form: { type: Object, required: true },
  genealogies: { type: Array, default: () => [] },
});
defineEmits(['submit']);

const surname = computed(() => surnameFromName(props.form.name));
</script>
