<script setup>
defineProps({ modelValue: Boolean, disabled: Boolean });
const emit = defineEmits(["update:modelValue"]);
</script>

<template>
  <label class="base-switch">
    <span class="switch-control">
      <input class="switch-input" type="checkbox" role="switch" :checked="modelValue"
        :aria-checked="modelValue" :disabled="disabled" @change="emit('update:modelValue', $event.target.checked)" />
      <span class="switch-track" aria-hidden="true" />
    </span>
    <span><slot /></span>
  </label>
</template>

<style scoped>
.base-switch { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
.switch-control { position: relative; display: inline-flex; flex-shrink: 0; }
.switch-input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: inherit; }
.switch-track { width: 36px; height: 20px; border-radius: 10px; background: #bfc4cc; pointer-events: none; transition: background-color 0.15s; }
.switch-track::after { content: ""; display: block; width: 16px; height: 16px; margin: 2px; border-radius: 50%; background: #fff; transition: transform 0.15s; }
.switch-input:checked + .switch-track { background: var(--primary, #1677ff); }
.switch-input:checked + .switch-track::after { transform: translateX(16px); }
.switch-input:focus-visible + .switch-track { outline: 2px solid var(--primary, #1677ff); outline-offset: 3px; }
.switch-input:disabled { cursor: not-allowed; }
.switch-input:disabled + .switch-track { opacity: 0.5; }
@media (prefers-reduced-motion: reduce) { .switch-track, .switch-track::after { transition: none; } }
</style>
