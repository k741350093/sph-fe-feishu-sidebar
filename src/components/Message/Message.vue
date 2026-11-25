<template>
  <div
    class="global-message"
    :class="[`global-message--${type}`, { 'is-visible': visible }]"
    :style="{ top: `${offset}px`, zIndex }"
  >
    <span class="global-message__icon" v-html="icons[type]"></span>
    <div class="global-message__body">
      <div v-if="title" class="global-message__title">{{ title }}</div>
      <div class="global-message__content">{{ message }}</div>
    </div>
  </div>
</template>

<script setup>
const icons = {
  success: `<svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
    <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm193.5 301.7l-210.6 292a31.8 31.8 0 0 1-51.7 0L318.5 484.9c-3.8-5.3 0-12.7 6.5-12.7h46.9c10.2 0 19.9 4.9 25.9 13.3l71.2 98.8 157.2-218c6-8.3 15.6-13.3 25.9-13.3H699c6.5 0 10.3 7.4 6.5 12.7z"/>
  </svg>`,
  warning: `<svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
    <path d="M955.7 856l-416-720c-6.2-10.7-16.9-16-27.7-16s-21.6 5.3-27.7 16l-416 720C56 877.4 71.4 904 96 904h832c24.6 0 40-26.6 27.7-48zM480 416c0-4.4 3.6-8 8-8h48c4.4 0 8 3.6 8 8v184c0 4.4-3.6 8-8 8h-48c-4.4 0-8-3.6-8-8V416zm32 352a48.01 48.01 0 0 1 0-96 48.01 48.01 0 0 1 0 96z"/>
  </svg>`,
  error: `<svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
    <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm165.4 618.2l-66-.3L512 563.4l-99.3 118.4-66.1.3c-4.4 0-8-3.5-8-8 0-1.9.7-3.7 1.9-5.2l130.1-155L340.5 359a8.32 8.32 0 0 1-1.9-5.2c0-4.4 3.6-8 8-8l66.1.3L512 464.6l99.3-118.4 66-.3c4.4 0 8 3.5 8 8 0 1.9-.7 3.7-1.9 5.2L553.5 514l130 155c1.2 1.5 1.9 3.3 1.9 5.2 0 4.4-3.6 8-8 8z"/>
  </svg>`,
  info: `<svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
    <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm32 664c0 4.4-3.6 8-8 8h-48c-4.4 0-8-3.6-8-8V456c0-4.4 3.6-8 8-8h48c4.4 0 8 3.6 8 8v272zm-32-344a48.01 48.01 0 0 1 0-96 48.01 48.01 0 0 1 0 96z"/>
  </svg>`
}

defineProps({
  visible: { type: Boolean, default: false },
  title:   { type: String,  default: '' },
  message: { type: String,  default: '' },
  type:    { type: String,  default: 'info' },
  offset:  { type: Number,  default: 20 },
  zIndex:  { type: Number,  default: 3000 }
})
</script>

<style scoped>
.global-message {
  position: fixed;
  left: 50%;
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;
  max-width: 480px;
  box-sizing: border-box;
  transform: translateX(-50%) translateY(-16px);
  padding: 9px 12px;
  border-radius: 8px;
  background: #fff;
  box-shadow:
    0 6px 16px rgba(0, 0, 0, 0.08),
    0 3px 6px -4px rgba(0, 0, 0, 0.12),
    0 9px 28px 8px rgba(0, 0, 0, 0.05);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1),
              transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.global-message.is-visible {
  opacity: 1;
  pointer-events: auto;
  transform: translateX(-50%) translateY(0);
}

/* 图标 */
.global-message__icon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  margin-top: 3px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.global-message__icon svg {
  width: 16px;
  height: 16px;
}

/* 文字区域 */
.global-message__body {
  flex: 1;
  min-width: 0;
}

.global-message__title {
  margin-bottom: 2px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5714;
  color: rgba(0, 0, 0, 0.88);
}

.global-message__content {
  font-size: 14px;
  line-height: 1.5714;
  word-break: break-word;
  color: rgba(0, 0, 0, 0.88);
}

/* 各类型图标颜色 */
.global-message--success .global-message__icon { color: #52c41a; }
.global-message--warning .global-message__icon { color: #faad14; }
.global-message--error   .global-message__icon { color: #ff4d4f; }
.global-message--info    .global-message__icon { color: #1677ff; }
</style>
