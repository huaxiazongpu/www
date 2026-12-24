<template>
  <div v-if="html" class="rich-html" v-html="html" @click="onClick"></div>
</template>

<script setup>
import { computed } from 'vue';
import { toRichHtml } from '../utils/richtext.js';

const props = defineProps({
  content: { type: String, default: '' },
});
const emit = defineEmits(['preview']);
const html = computed(() => toRichHtml(props.content));

function onClick(ev) {
  const img = ev.target.closest?.('img');
  if (img?.src) emit('preview', img.getAttribute('src') || img.src);
}
</script>
