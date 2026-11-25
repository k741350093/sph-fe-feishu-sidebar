<template>
  <div class="alert" :class="`alert--${type}`" role="status">
    <span v-if="showIcon" class="alert__icon" v-html="icons[type] || icons.info"></span>
    <div class="alert__content">
      <div v-if="title" class="alert__title">{{ title }}</div>
      <div v-if="message" class="alert__message">{{ message }}</div>
      <slot />
    </div>
    <button v-if="closable" class="alert__close" type="button" aria-label="关闭提示" @click="$emit('close')">
      ×
    </button>
  </div>
</template>

<script setup>
defineEmits(['close']);

defineProps({
  type: { type: String, default: 'info' },
  title: { type: String, default: '' },
  message: { type: String, default: '' },
  showIcon: { type: Boolean, default: false },
  closable: { type: Boolean, default: false },
});

const icons = {
  success: `<svg viewBox="0 0 1024 1024" aria-hidden="true" fill="currentColor">
    <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm193.5 301.7l-210.6 292a31.8 31.8 0 0 1-51.7 0L318.5 484.9c-3.8-5.3 0-12.7 6.5-12.7h46.9c10.2 0 19.9 4.9 25.9 13.3l71.2 98.8 157.2-218c6-8.3 15.6-13.3 25.9-13.3H699c6.5 0 10.3 7.4 6.5 12.7z"/>
  </svg>`,
  warning: `<svg viewBox="0 0 1024 1024" aria-hidden="true" fill="currentColor">
    <path d="M955.7 856l-416-720c-6.2-10.7-16.9-16-27.7-16s-21.6 5.3-27.7 16l-416 720C56 877.4 71.4 904 96 904h832c24.6 0 40-26.6 27.7-48zM480 416c0-4.4 3.6-8 8-8h48c4.4 0 8 3.6 8 8v184c0 4.4-3.6 8-8 8h-48c-4.4 0-8-3.6-8-8V416zm32 352a48.01 48.01 0 0 1 0-96 48.01 48.01 0 0 1 0 96z"/>
  </svg>`,
  error: `<svg viewBox="0 0 1024 1024" aria-hidden="true" fill="currentColor">
    <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm165.4 618.2l-66-.3L512 563.4l-99.3 118.4-66.1.3c-4.4 0-8-3.5-8-8 0-1.9.7-3.7 1.9-5.2l130.1-155L340.5 359a8.32 8.32 0 0 1-1.9-5.2c0-4.4 3.6-8 8-8l66.1.3L512 464.6l99.3-118.4 66-.3c4.4 0 8 3.5 8 8 0 1.9-.7 3.7-1.9 5.2L553.5 514l130 155c1.2 1.5 1.9 3.3 1.9 5.2 0 4.4-3.6 8-8 8z"/>
  </svg>`,
  info: `<svg viewBox="0 0 1024 1024" aria-hidden="true" fill="currentColor">
    <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm32 664c0 4.4-3.6 8-8 8h-48c-4.4 0-8-3.6-8-8V456c0-4.4 3.6-8 8-8h48c4.4 0 8 3.6 8 8v272zm-32-344a48.01 48.01 0 0 1 0-96 48.01 48.01 0 0 1 0 96z"/>
  </svg>`,
};
</script>

<style scoped>
.alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px;
  border: 1px solid;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.5;
}

.alert__icon {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-top: 1px;
}

.alert__icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.alert__content {
  flex: 1;
  min-width: 0;
}

.alert__title {
  margin-bottom: 2px;
  font-weight: 600;
}

.alert__message {
  word-break: break-word;
}

.alert__close {
  flex-shrink: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  opacity: 0.7;
}

.alert__close:hover {
  opacity: 1;
}

.alert--info {
  background: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.alert--success {
  background: #ecfdf5;
  border-color: #86efac;
  color: #166534;
}

.alert--warning {
  background: #fef3c7;
  border-color: #fde68a;
  color: #92400e;
}

.alert--error {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}
</style>
