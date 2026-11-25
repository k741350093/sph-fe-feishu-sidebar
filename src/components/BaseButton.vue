<template>
  <button class="base-button" :class="[
    `base-button--${type}`,
    `base-button--${size}`,
    {
      'is-loading': loading,
      'is-text': text,
      'is-link': link,
      'is-icon': icon
    }
  ]" type="button" :disabled="disabled || loading" @click="handleClick">
    <span v-if="loading" class="base-button-spinner" aria-hidden="true"></span>

    <!-- 按钮内容 -->
    <span v-else class="base-button-content">
      <slot></slot>
    </span>
  </button>
</template>

<script setup>
const props = defineProps({
  type: {
    type: String,
    default: 'default',
    validator: (val) => ['default', 'primary', 'danger'].includes(val)
  },
  size: {
    type: String,
    default: 'medium'
  },
  disabled: {
    type: Boolean,
    default: false
  },
  loading: {
    type: Boolean,
    default: false
  },
  text: {
    type: Boolean,
    default: false
  },
  link: {
    type: Boolean,
    default: false
  },
  icon: {
    type: Boolean,
    default: false
  },
  width: {
    type: String,
    default: 'auto'
  }
})

const emit = defineEmits(['click'])

const handleClick = (event) => {
  event.preventDefault()
  if (props.disabled || props.loading) {
    return
  }
  emit('click', event)
}
</script>

<style scoped>
.base-button {
  --button-bg: var(--secondary, #e7e7e7);
  --button-hover-bg: var(--secondary-hover, #d7d7d7);
  --button-color: #1f2329;
  --button-hover-color: var(--button-color);
  --button-text-color: var(--button-color);
  --button-text-hover-color: var(--button-text-color);
  --button-text-hover-bg: var(--secondary, #e7e7e7);

  border: none;
  background: var(--button-bg);
  color: var(--button-color);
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
  transition: background-color 0.2s ease, color 0.2s ease, opacity 0.2s ease;
  width: v-bind(width);
}

.base-button.is-icon {
  width: 32px;
  min-width: 32px;
  padding: 0;
}

.base-button--small {
  height: 28px;
  padding: 0 8px;
  font-size: 14px;
}

.base-button--medium {
  height: 32px;
  padding: 0 12px;
  font-size: 14px;
}

.base-button--large {
  height: 40px;
  padding: 0 16px;
  font-size: 14px;
}

.base-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 各类型只配置组件内部颜色变量，default 使用基础值。 */
.base-button--primary {
  --button-bg: var(--primary, #1677ff);
  --button-hover-bg: var(--primary-hover, #4096ff);
  --button-color: #fff;
  --button-text-color: var(--primary, #1677ff);
  --button-text-hover-color: var(--primary-hover, #4096ff);
  --button-text-hover-bg: #ecf5ff;
}

.base-button--danger {
  --button-bg: #ff4d4f;
  --button-hover-bg: #ff7875;
  --button-color: #fff;
  --button-text-color: #ff4d4f;
  --button-text-hover-color: #ff7875;
  --button-text-hover-bg: #ffeeee;
}

/* 实心、链接按钮共用悬停规则。 */
.base-button:not(:disabled):hover {
  background: var(--button-hover-bg);
  color: var(--button-hover-color);
}

/* 各类型的文本按钮共用同一套规则。 */
.base-button.is-text {
  background: transparent;
  color: var(--button-text-color);
}

.base-button.is-text:not(:disabled):hover {
  background: var(--button-text-hover-bg);
  color: var(--button-text-hover-color);
}

.base-button.is-link {
  margin: 0;
  padding: 0;
  background: transparent;
  color: var(--button-text-color);
}

.base-button.is-link:not(:disabled):hover {
  background: transparent;
  color: var(--button-text-hover-color);
}

/* 虚线按钮 */
.base-button.is-dashed {
  background: #fff;
  border: 1px dashed #c9cdd4;
  color: #1f2329;
}

.base-button.is-dashed:not(:disabled):hover {
  background: #f5f9ff;
  border-color: var(--primary, #1677ff);
  color: var(--primary, #1677ff);
}

.base-button>* {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.base-button-spinner {
  position: relative;
  width: 16px;
  height: 16px;
  display: inline-block;
  flex: 0 0 auto;
  border-radius: 50%;
  color: inherit;
  animation: base-button-spin 0.7s linear infinite;
}

.base-button-spinner::before,
.base-button-spinner::after {
  content: '';
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  border-radius: 50%;
}

.base-button-spinner::before {
  border: 2px solid transparent;
  border-top-color: currentColor;
  border-right-color: currentColor;
  opacity: 0.9;
}

.base-button-spinner::after {
  inset: 4px;
  border: 2px solid transparent;
  border-bottom-color: currentColor;
  border-left-color: currentColor;
  opacity: 0.35;
  animation: base-button-spin-reverse 1.1s linear infinite;
}

.base-button-content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  line-height: 1;
}

@keyframes base-button-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes base-button-spin-reverse {
  to {
    transform: rotate(-360deg);
  }
}
</style>
