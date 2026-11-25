<template>
  <div class="base-tabs">
    <div
      class="base-tabs__track"
      :style="trackStyle"
    >
      <div
        class="base-tabs__slider"
        :style="sliderStyle"
      />
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        class="base-tabs__tab"
        :class="{ 
          'base-tabs__tab--active': modelValue === option.value,
          'base-tabs__tab--disabled': option.disabled
        }"
        :disabled="option.disabled"
        @click="select(option.value)"
      >
        <span class="base-tabs__label">{{ option.label }}</span>
      </button>
    </div>
    <p v-if="hint || $slots.hint" class="base-tabs__hint">
      <slot name="hint">{{ hint }}</slot>
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: {
    type: [String, Number],
    required: true,
  },
  options: {
    type: Array,
    required: true,
    validator: (list) => list.length > 0 && list.every((item) => 'value' in item && 'label' in item),
  },
  hint: {
    type: String,
    default: '',
  },
  gap: {
    type: Number,
    default: 4,
  },
  padding: {
    type: Number,
    default: 4,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const activeIndex = computed(() => {
  const index = props.options.findIndex((item) => item.value === props.modelValue)
  return index >= 0 ? index : 0
})

const trackStyle = computed(() => ({
  '--segmented-gap': `${props.gap}px`,
  '--segmented-padding': `${props.padding}px`,
}))

const sliderStyle = computed(() => {
  const count = props.options.length
  const index = activeIndex.value
  const gap = props.gap
  const pad = props.padding
  const totalGap = (count - 1) * gap

  return {
    width: `calc((100% - ${pad * 2}px - ${totalGap}px) / ${count})`,
    transform: index === 0 ? 'none' : `translateX(calc(${index} * (100% + ${gap}px)))`,
  }
})

const select = (value) => {
  const option = props.options.find(opt => opt.value === value)
  if (option?.disabled) return
  if (value === props.modelValue) return
  emit('update:modelValue', value)
  emit('change', value)
}
</script>

<style scoped>
.base-tabs {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.base-tabs__track {
  position: relative;
  display: flex;
  padding: var(--segmented-padding);
  background: #f2f3f5;
  border-radius: 8px;
  gap: var(--segmented-gap);
}

.base-tabs__slider {
  position: absolute;
  top: var(--segmented-padding);
  left: var(--segmented-padding);
  height: calc(100% - var(--segmented-padding) * 2);
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 0;
  pointer-events: none;
}

.base-tabs__tab {
  position: relative;
  z-index: 1;
  flex: 1;
  padding: 8px 12px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #646a73;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.base-tabs__tab:hover:not(.base-tabs__tab--active):not(.base-tabs__tab--disabled) {
  color: #1f2329;
}

.base-tabs__tab--active {
  color: #3370ff;
}

.base-tabs__tab--disabled {
  color: #c9cdd4;
  cursor: not-allowed;
  opacity: 0.65;
}

.base-tabs__label {
  white-space: nowrap;
}

.base-tabs__hint {
  margin: 0;
  font-size: 12px;
  color: #8f959e;
  line-height: 1.5;
}
</style>
