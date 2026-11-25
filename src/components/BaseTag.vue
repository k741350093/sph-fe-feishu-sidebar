<template>
  <span class="base-tag" :class="`base-tag--${size}`" :style="tagStyle">
    <slot>{{ text }}</slot>
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  text: {
    type: String,
    default: ''
  },
  color: {
    type: String,
    default: 'default'
  },
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium'].includes(value)
  }
})

const colorMap = {
  default: {
    color: '#4e5969',
    backgroundColor: '#f2f3f5',
    borderColor: '#e5e6eb'
  },
  green: {
    color: '#237804',
    backgroundColor: '#f6ffed',
    borderColor: '#b7eb8f'
  },
  red: {
    color: '#cf1322',
    backgroundColor: '#fff1f0',
    borderColor: '#ffa39e'
  },
  blue: {
    color: '#0958d9',
    backgroundColor: '#e6f4ff',
    borderColor: '#91caff'
  },
  orange: {
    color: '#d46b08',
    backgroundColor: '#fff7e6',
    borderColor: '#ffd591'
  }
}

const tagStyle = computed(() => colorMap[props.color] || colorMap.default)
</script>

<style scoped>
.base-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  border: 1px solid;
  border-radius: 4px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
}

.base-tag--small {
  height: 20px;
  padding: 0 6px;
  font-size: 12px;
}

.base-tag--medium {
  height: 22px;
  padding: 0 8px;
  font-size: 12px;
}
</style>
