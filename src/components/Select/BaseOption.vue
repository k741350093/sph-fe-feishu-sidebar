<template>
  <div
    ref="optionRef"
    class="select-option"
    :class="{ selected: selected, disabled: disabled }"
    role="option"
    :aria-selected="selected"
    :aria-disabled="disabled"
    @click="handleClick"
  >
    <slot>{{ label }}</slot>
  </div>
</template>

<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps({
  value: { type: [String, Number, Boolean], required: true },
  label: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
});

const SELECT_CONTEXT_KEY = 'base-select-context';
const selectContext = inject(SELECT_CONTEXT_KEY, null);
const optionRef = ref(null);
const slotTextLabel = ref('');

const resolvedLabel = computed(() => {
  return props.label || slotTextLabel.value || String(props.value);
});

const selected = computed(() => {
  if (!selectContext?.isSelected) return false;
  return selectContext.isSelected(props.value);
});

async function syncOptionMeta() {
  if (!selectContext?.registerOption) return;
  if (!props.label && optionRef.value) {
    await nextTick();
    slotTextLabel.value = optionRef.value.textContent?.trim() || '';
  }
  selectContext.registerOption({
    value: props.value,
    label: resolvedLabel.value,
  });
}

function handleClick() {
  if (props.disabled) return;
  if (!selectContext?.selectOption) return;
  selectContext.selectOption(props.value);
}

watch(
  () => [props.value, props.label],
  ([newValue], [oldValue]) => {
    if (selectContext?.unregisterOption && oldValue !== newValue) {
      selectContext.unregisterOption(oldValue);
    }
    syncOptionMeta();
  }
);

onMounted(() => {
  syncOptionMeta();
});

onBeforeUnmount(() => {
  if (!selectContext?.unregisterOption) return;
  selectContext.unregisterOption(props.value);
});
</script>

