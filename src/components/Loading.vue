<template>
  <div
    class="loading-root"
    :aria-busy="loading ? 'true' : 'false'"
  >
    <div class="loading-root__body">
      <slot />
    </div>
    <transition name="loading-fade">
      <div
        v-if="loading"
        class="loading-mask"
        role="status"
        aria-live="polite"
      >
        <div class="loading-inner">
          <slot name="icon">
            <i class="loading-spinner" aria-hidden="true" />
          </slot>
          <slot name="hint">
            <span v-if="text" class="loading-text">{{ text }}</span>
          </slot>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
defineOptions({
  name: 'Loading'
})

defineProps({
  loading: {
    type: Boolean,
    default: false
  },
  /** 可选；不传或空字符串则只显示转圈 */
  text: {
    type: String,
    default: ''
  }
})
</script>

<style scoped>
.loading-root {
  position: relative;
  display: block;
  width: 100%;
  min-height: inherit;
}

.loading-root__body {
  min-height: inherit;
}

.loading-mask {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
}

.loading-inner {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
  max-width: 100%;
  color: var(--loading-text-color, #4e5969);
}

.loading-spinner {
  flex-shrink: 0;
  box-sizing: border-box;
  width: 28px;
  height: 28px;
  border-style: solid;
  border-width: 3px;
  border-color: var(--loading-spinner-track, #f3f3f3);
  border-top-color: var(--primary, #1677ff);
  border-radius: 50%;
  animation: loadingSpin 1s linear infinite;
}

.loading-text {
  flex-shrink: 0;
  font-size: 14px;
  line-height: 1.4;
  text-align: start;
  white-space: nowrap;
}

.loading-fade-enter-active,
.loading-fade-leave-active {
  transition: opacity 0.16s ease;
}

.loading-fade-enter-from,
.loading-fade-leave-to {
  opacity: 0;
}

@keyframes loadingSpin {
  to {
    transform: rotate(360deg);
  }
}
</style>
