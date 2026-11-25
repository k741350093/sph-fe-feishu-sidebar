<template>
  <textarea class="base-textarea" :value="modelValue" :placeholder="placeholder" :disabled="disabled"
    :autocomplete="autocomplete" :maxlength="maxlength" :rows="rows" @input="onInput"
    @focus="emit('focus', $event)" @blur="emit('blur', $event)" @change="emit('change', $event)" />
</template>

<script setup>
defineProps({
  modelValue: {
    type: [String, Number],
    default: ''
  },
  placeholder: {
    type: String,
    default: undefined
  },
  disabled: {
    type: Boolean,
    default: false
  },
  autocomplete: {
    type: String,
    default: undefined
  },
  maxlength: {
    type: [String, Number],
    default: undefined
  },
  rows: {
    type: Number,
    default: 4
  }
})

const emit = defineEmits(['update:modelValue', 'input', 'focus', 'blur', 'change'])

const onInput = (event) => {
  emit('update:modelValue', event.target.value)
  emit('input', event)
}
</script>

<style scoped>
.base-textarea {
  flex: 1;
  min-width: 0;
  width: 100%;
  min-height: 88px;
  padding: 8px 12px;
  border: 1px solid #e5e6eb;
  border-radius: 6px;
  color: #1f2329;
  font-family: inherit;
  font-size: 14px;
  font-weight: 400;
  line-height: 1.5;
  resize: vertical;
  box-sizing: border-box;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.base-textarea::placeholder {
  color: #9ca3af;
  font-size: 14px;
  font-weight: 400;
}

.base-textarea:hover {
  border-color: var(--primary, #1677ff);
}

.base-textarea:focus {
  outline: none;
  border-color: var(--primary, #1677ff);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary, #1677ff) 15%, transparent);
}

.base-textarea:disabled {
  background: #f5f5f5;
  cursor: not-allowed;
  opacity: 0.7;
}
</style>
