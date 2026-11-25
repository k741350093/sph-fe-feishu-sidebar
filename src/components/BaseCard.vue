<template>
  <div :class="[
    'base-card',
    {
      'base-card--clickable': clickable,
      'base-card--shadow-always': shadow === 'always',
      'base-card--shadow-hover': shadow === 'hover',
      'base-card--border': border,
      'base-card--rounded': rounded
    }
  ]" :style="cardStyle" @click="handleClick">
    <div class="base-card__inner">
      <div v-if="title || icon || $slots.extra" class="base-card__header">
        <div class="base-card__header-main">
          <div v-if="icon" class="base-card__icon">{{ icon }}</div>
          <div v-if="title" class="base-card__title">{{ title }}</div>
        </div>

        <div v-if="$slots.extra" class="base-card__header-extra">
          <slot name="extra"></slot>
        </div>
      </div>

      <div class="base-card__content" :style="bodyStyle">
        <slot>
          {{ content }}
        </slot>
      </div>

      <div v-if="$slots.footer" class="base-card__footer">
        <slot name="footer"></slot>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

// 定义props
const props = defineProps({
  // 标题
  title: {
    type: String,
    default: ''
  },
  // 图标
  icon: {
    type: String,
    default: ''
  },
  // 内容
  content: {
    type: String,
    default: ''
  },
  // 是否可点击
  clickable: {
    type: Boolean,
    default: false
  },
  // 阴影模式：always(始终显示)、hover(悬停显示)、never(不显示)
  shadow: {
    type: String,
    default: 'always',
    validator: (value) => ['always', 'hover', 'never'].includes(value)
  },
  // 是否显示边框
  border: {
    type: Boolean,
    default: false
  },
  // 是否圆角
  rounded: {
    type: Boolean,
    default: true
  },
  // 自定义样式
  customStyle: {
    type: Object,
    default: () => ({})
  },
  // 背景色
  backgroundColor: {
    type: String,
    default: '#ffffff'
  },
  // 最小高度
  minHeight: {
    type: String,
    default: 'auto'
  },
  // 内容样式
  bodyStyle: {
    type: Object,
    default: () => ({})
  }
})

// 定义事件
const emit = defineEmits(['click'])

// 计算样式
const cardStyle = computed(() => ({
  backgroundColor: props.backgroundColor,
  minHeight: props.minHeight,
  ...props.customStyle
}))

// 处理点击事件
const handleClick = () => {
  if (props.clickable) {
    emit('click')
  }
}
</script>

<style scoped>
.base-card {
  background: var(--card-background);
  border-radius: var(--radius-card);
  transition: box-shadow 0.3s ease, transform 0.3s ease;
  overflow: hidden;
  position: relative;
}

.base-card__inner {
  display: flex;
  flex-direction: column;
  min-height: inherit;
}

/* 始终显示阴影 */
.base-card--shadow-always {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

/* 悬停时显示阴影 */
.base-card--shadow-hover {
  box-shadow: none;
  transition: box-shadow 0.3s ease;
}

.base-card--shadow-hover:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.base-card--border {
  border: 1px solid #e5e5e5;
}

.base-card--rounded {
  border-radius: var(--radius-card);
}

.base-card--clickable {
  cursor: pointer;
}

.base-card--clickable:hover {
  transform: translateY(-2px);
}

.base-card__header {
  display: flex;
  align-items: center;
  min-height: 32px;
  padding: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.base-card__header-main {
  display: flex;
  align-items: center;
  flex: 1;
}

.base-card__header-extra {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-shrink: 0;
}

.base-card__icon {
  font-size: 24px;
  line-height: 1;
}

.base-card__title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  line-height: 1.5;
  flex: 1;
}

.base-card__content {
  flex: 1 1 auto;
  color: #333;
  padding: 12px;
}

.base-card__footer {
  padding: 12px;
  border-top: 1px solid #f0f0f0;
}

</style>
