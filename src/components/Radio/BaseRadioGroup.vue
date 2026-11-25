<template>
  <div class="base-radio-group" role="radiogroup">
    <slot></slot>
  </div>
</template>

<script setup>
import { provide } from 'vue'

const RADIO_GROUP_KEY = 'base-radio-group'

const props = defineProps({
  modelValue: {
    type: [String, Number, Boolean],
    default: ''
  },
  disabled: {
    type: Boolean,
    default: false
  },
  name: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

provide(RADIO_GROUP_KEY, {
  props,
  onChange(value, event) {
    emit('update:modelValue', value)
    emit('change', value, event)
  }
})
</script>

<style scoped>
.base-radio-group {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  min-height: 32px;
}
</style>
