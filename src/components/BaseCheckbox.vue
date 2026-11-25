<template>
  <label class="checkbox" :class="{ disabled, checked: isChecked }">
    <input 
      type="checkbox" 
      class="checkbox-input" 
      :checked="isChecked" 
      :disabled="disabled"
      @change="handleChange" 
    />
    <span class="checkbox-box">
      <svg v-if="isChecked" class="checkbox-check" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 6L5 9L10 3" stroke="white" stroke-width="2" fill="none" stroke-linecap="round"
          stroke-linejoin="round" />
      </svg>
    </span>
    <span class="checkbox-text">
      <slot />
    </span>
  </label>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: {
    type: [Boolean, Array],
    default: undefined
  },
  value: {
    type: [String, Number, Boolean],
    default: undefined
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const isChecked = computed(() => {
  const mv = props.modelValue
  if (Array.isArray(mv)) {
    if (props.value === undefined) return false
    return mv.includes(props.value)
  }
  return !!mv
})

function handleChange(event) {
  if (props.disabled) return

  const mv = props.modelValue
  if (Array.isArray(mv)) {
    if (props.value === undefined) return
    const current = [...mv]
    const index = current.indexOf(props.value)

    if (index > -1) {
      current.splice(index, 1)
    } else {
      current.push(props.value)
    }

    emit('update:modelValue', current)
  } else {
    emit('update:modelValue', event.target.checked)
  }
}
</script>

<style scoped>
.checkbox {
  position: relative;
  display: inline-flex;
  gap: 5px;
  align-items: center;
  justify-content: flex-start;
  vertical-align: middle;
  cursor: pointer;
  flex-shrink: 0;
}

.checkbox.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.checkbox-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
  margin: 0;
}

.checkbox-input:focus-visible+.checkbox-box {
  outline: 2px solid var(--primary-color, #1677ff);
  outline-offset: 2px;
}

.checkbox-box {
  width: 18px;
  height: 18px;
  border: 2px solid #B8B8B8;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s, background-color 0.2s;
  flex-shrink: 0;
}

.checked .checkbox-box {
  background: var(--primary, #1677ff);
  border-color: var(--primary, #1677ff);
}

.checkbox:not(.disabled):hover .checkbox-box {
  border-color: var(--primary, #1677ff);
}

.checkbox-check {
  width: 10px;
  height: 10px;
  display: block;
}

.checkbox-text {
  font-size: 14px;
  line-height: 1.4;
  color: var(--color-text-primary, #303133);
}
</style>