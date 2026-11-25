<template>
  <label
    class="base-radio"
    :class="{
      'is-checked': isChecked,
      'is-disabled': isDisabled
    }"
    @click="handleClick"
  >
    <input
      type="radio"
      class="radio-input"
      :value="value"
      :checked="isChecked"
      :disabled="isDisabled"
      :name="resolvedName"
      @change="handleChange"
    />
    <span class="radio-indicator"></span>
    <span v-if="$slots.default" class="radio-text">
      <slot></slot>
    </span>
  </label>
</template>

<script setup>
import { computed, inject } from 'vue'

const RADIO_GROUP_KEY = 'base-radio-group'

const props = defineProps({
  modelValue: {
    type: [String, Number, Boolean],
    default: ''
  },
  value: {
    type: [String, Number, Boolean],
    required: true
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

const group = inject(RADIO_GROUP_KEY, null)

const currentValue = computed(() => group ? group.props.modelValue : props.modelValue)
const isDisabled  = computed(() => props.disabled || Boolean(group?.props.disabled))
const resolvedName = computed(() => props.name || group?.props.name || '')
const isChecked   = computed(() => currentValue.value === props.value)

function handleChange(event) {
  if (isDisabled.value) return
  if (group) {
    group.onChange(props.value, event)
  } else {
    emit('update:modelValue', props.value)
    emit('change', props.value, event)
  }
}

function handleClick(event) {
  if (isDisabled.value) {
    event.preventDefault()
    return
  }
  if (!isChecked.value) {
    handleChange(event)
  }
}
</script>

<style scoped>
.base-radio {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
  font-size: 14px;
  color: inherit;
  transition: all 0.2s ease;
}

.base-radio.is-disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.radio-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
  margin: 0;
}

.radio-indicator {
  position: relative;
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid #dcdfe6;
  border-radius: 50%;
  background-color: #ffffff;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.radio-indicator::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0);
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--primary-color, #1677ff);
  transition: transform 0.2s ease;
}

.base-radio.is-checked .radio-indicator {
  border-color: var(--primary-color, #1677ff);
}

.base-radio.is-checked .radio-indicator::after {
  transform: translate(-50%, -50%) scale(1);
}

.base-radio:hover:not(.is-disabled) .radio-indicator {
  border-color: var(--primary-color, #1677ff);
}

.base-radio.is-disabled .radio-indicator {
  border-color: #e4e7ed;
  background-color: #f5f7fa;
  cursor: not-allowed;
}

.base-radio.is-disabled.is-checked .radio-indicator::after {
  background-color: #c0c4cc;
}

.radio-text {
  font-size: inherit;
  line-height: 1.5;
}

.radio-input:focus + .radio-indicator {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary-color, #1677ff) 20%, transparent);
}

@media (prefers-color-scheme: dark) {
  .radio-indicator {
    border-color: #4c4d4f;
    background-color: #1a1a1a;
  }

  .base-radio.is-checked .radio-indicator {
    background-color: #1a1a1a;
  }

  .base-radio.is-disabled .radio-indicator {
    border-color: #2d2d2d;
    background-color: #262626;
  }
}
</style>