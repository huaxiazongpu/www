<template>
  <div class="field">
    <label>姓 *</label>
    <input :value="surname" :disabled="disabled" maxlength="20" placeholder="如 何" @input="$emit('update:surname', $event.target.value)" />
  </div>
  <div class="field">
    <label>名 *</label>
    <input :value="givenName" :disabled="disabled" maxlength="40" :placeholder="givenPlaceholder" @input="$emit('update:givenName', $event.target.value)" />
    <p v-if="hint" class="hint">{{ hint }}</p>
  </div>
</template>

<script setup>
defineProps({
  surname: { type: String, default: '' },
  givenName: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  hint: { type: String, default: '谱里通常只写名，姓单独存放。' },
  givenPlaceholder: { type: String, default: '如 廷芳' },
});
defineEmits(['update:surname', 'update:givenName']);
</script>
