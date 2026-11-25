<template>
  <div v-if="hasSuffixArea" class="base-input-wrap">
    <input :id="inputId" class="base-input base-input--has-suffix" :class="`base-input--${size}`"
      :type="resolvedHtmlType" :value="modelValue" :placeholder="placeholder" :disabled="disabled"
      :autocomplete="autocomplete" :min="min" :max="max" :maxlength="maxlength" @input="onInput"
      @focus="emit('focus', $event)" @blur="emit('blur', $event)" @change="emit('change', $event)"
      @paste="emit('paste', $event)" />
    <div class="base-input-suffix">
      <button v-if="isPassword" type="button" class="base-input-toggle-password" :disabled="disabled"
        :aria-label="passwordVisible ? '隐藏密码' : '显示密码'" @click="togglePasswordVisible">
        <!-- 密码隐藏：睁眼，点击可显示 -->
        <svg v-if="!passwordVisible" class="base-input-eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <!-- 密码可见：闭眼/划线，点击可隐藏 -->
        <svg v-else class="base-input-eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path
            d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      </button>
      <slot v-else name="suffix" />
    </div>
  </div>
  <input v-else :id="inputId" class="base-input" :class="`base-input--${size}`" :type="resolvedHtmlType"
    :value="modelValue" :placeholder="placeholder" :disabled="disabled" :autocomplete="autocomplete" :min="min"
    :max="max" :maxlength="maxlength" @input="onInput" @focus="emit('focus', $event)" @blur="emit('blur', $event)"
    @change="emit('change', $event)" @paste="emit('paste', $event)" />
</template>

<script setup>
import { ref, useSlots, computed } from 'vue'

const props = defineProps({
  inputId: { type: String, default: undefined },
  modelValue: {
    type: [String, Number],
    default: ''
  },
  /** 输入类型：text | password | number | email | tel | url | search */
  type: {
    type: String,
    default: 'text'
  },
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value)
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
  min: {
    type: [String, Number],
    default: undefined
  },
  max: {
    type: [String, Number],
    default: undefined
  },
  maxlength: {
    type: [String, Number],
    default: undefined
  }
})

const emit = defineEmits(['update:modelValue', 'input', 'focus', 'blur', 'change', 'paste'])
const slots = useSlots()
const passwordVisible = ref(false)

const isPassword = computed(() => props.type === 'password')
const hasCustomSuffix = computed(() => Boolean(slots.suffix))
const hasSuffixArea = computed(() => isPassword.value || hasCustomSuffix.value)

const resolvedHtmlType = computed(() => {
  if (isPassword.value) {
    return passwordVisible.value ? 'text' : 'password'
  }
  return props.type
})

const togglePasswordVisible = () => {
  passwordVisible.value = !passwordVisible.value
}

const onInput = (event) => {
  emit('update:modelValue', event.target.value)
  emit('input', event)
}
</script>

<style scoped>
.base-input-wrap {
  position: relative;
  width: 100%;
}

.base-input {
  width: 100%;
  border: 1px solid #e5e6eb;
  border-radius: 6px;
  color: #1f2329;
  line-height: 1;
  font-family: inherit;
  font-weight: 400;
  box-sizing: border-box;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.base-input::placeholder {
  color: #9ca3af;
  font-size: 14px;
  font-weight: 400;
}

.base-input--small {
  height: 28px;
  padding: 0 10px;
  font-size: 12px;
}

.base-input--medium {
  height: 32px;
  padding: 0 12px;
  font-size: 14px;
}

.base-input--large {
  height: 40px;
  padding: 0 14px;
  font-size: 15px;
}

.base-input--has-suffix {
  padding-right: 40px;
}

.base-input:hover {
  border-color: var(--primary, #1677ff);
}

.base-input:focus {
  outline: none;
  border-color: var(--primary, #1677ff);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary, #1677ff) 15%, transparent);
}

.base-input:disabled {
  background-color: #f5f6f7;
  color: #8f959e;
  border-color: #dee0e3;
  cursor: not-allowed;
}

.base-input-suffix {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 1;
}

.base-input-toggle-password {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  background: none;
  border: none;
  border-radius: 4px;
  color: #8c8c8c;
  cursor: pointer;
}

.base-input-eye-icon {
  width: 18px;
  height: 18px;
}

.base-input-toggle-password:hover:not(:disabled) {
  color: #595959;
  background: rgba(0, 0, 0, 0.04);
}

.base-input-toggle-password:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>
