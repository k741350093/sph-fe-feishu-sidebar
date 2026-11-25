<template>
  <Teleport to="body">
    <Transition name="base-modal-fade">
      <div v-if="modelValue" class="base-modal-root" @click="onOverlayClick">
        <div ref="dialogRef" class="base-modal" :style="dialogStyle" role="dialog" aria-modal="true" tabindex="-1"
          @click.stop>
          <div v-if="$slots.title || title || showClose" class="base-modal__header">
            <div class="base-modal__title">
              <slot name="title">
                <span>{{ title }}</span>
              </slot>
            </div>
            <button v-if="showClose" class="base-modal__close" aria-label="关闭" @click="handleCancel">
              <svg width="16" height="16" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M8 8L40 40" stroke="currentColor" stroke-width="4" stroke-linecap="round"
                  stroke-linejoin="round" />
                <path d="M8 40L40 8" stroke="currentColor" stroke-width="4" stroke-linecap="round"
                  stroke-linejoin="round" />
              </svg>
            </button>
          </div>

          <div class="base-modal__body">
            <div v-if="content">{{ content }}</div>
            <slot v-else></slot>
          </div>

          <div class="base-modal__footer">
            <slot v-if="$slots.footer" name="footer" />
            <template v-else>
              <button class="base-modal__btn base-modal__btn--secondary" @click="handleCancel">
                {{ cancelText }}
              </button>
              <button class="base-modal__btn base-modal__btn--primary" @click="handleConfirm">
                {{ confirmText }}
              </button>
            </template>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { Comment, computed, ref, useSlots, watch } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  content: { type: String, default: '' },
  width: { type: [Number, String], default: '520px' },
  showClose: { type: Boolean, default: true },
  closeOnOverlay: { type: Boolean, default: false },
  confirmText: { type: String, default: '确定' },
  cancelText: { type: String, default: '取消' }
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

const slots = useSlots()
const dialogRef = ref(null)

const dialogStyle = computed(() => ({
  width: props.width ? (typeof props.width === 'number' ? `${props.width}px` : props.width) : undefined
}))

function close() {
  emit('update:modelValue', false)
}

function handleConfirm(e) {
  emit('confirm', e)
  close()
}

function handleCancel(e) {
  emit('cancel', e)
  close()
}

function onOverlayClick() {
  if (!props.closeOnOverlay) return
  handleCancel()
}

watch(
  () => props.modelValue,
  (val) => {
    if (!val) return
    requestAnimationFrame(() => {
      dialogRef.value?.focus?.()
    })
  }
)
</script>

<style scoped>
.base-modal-root {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.45);
}

.base-modal {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 48px);
  position: relative;
  background: #fff;
  border-radius: var(--radius-card);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
  outline: none;
  overflow: hidden;
  padding: 20px;
}

/* 为内容区外扩的焦点阴影留出空间，抵消边距以保持控件原有对齐。 */
.base-modal__body {
  min-height: 0;
  overflow-y: auto;
  padding: 4px;
  margin: -4px;
}

.base-modal__header,
.base-modal__footer {
  flex-shrink: 0;
}
.base-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 16px;
}

.base-modal__title {
  font-size: 18px;
  font-weight: 500;
  color: rgba(0, 0, 0, 0.88);
}

.base-modal__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: var(--radius);
  font-size: 22px;
  line-height: 1;
  padding: 0;
  cursor: pointer;
  color: #666;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.base-modal__close:hover {
  color: #333;
  background: rgba(0, 0, 0, 0.06);
}

.base-modal__footer {
  margin-top: 12px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--control-gap);
}

.base-modal__btn {
  appearance: none;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: var(--radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  line-height: 1;
  white-space: nowrap;
  font-size: 14px;
  box-sizing: border-box;
  transition: background-color 0.2s ease, opacity 0.2s ease;
  height: 32px;
  padding: 0 16px;
}

.base-modal__btn--primary {
  background: var(--primary, #1677ff);
  color: #fff;
}

.base-modal__btn--primary:hover {
  background: var(--primary-hover, #4096ff);
}

.base-modal__btn--secondary {
  background: var(--secondary, #e7e7e7);
  color: #1f2329;
}

.base-modal__btn--secondary:hover {
  background: var(--secondary-hover, #d7d7d7);
}

.base-modal-fade-enter-active,
.base-modal-fade-leave-active {
  transition: opacity 0.15s ease;
}

.base-modal-fade-enter-from,
.base-modal-fade-leave-to {
  opacity: 0;
}
</style>
