<template>
  <div ref="selectRef" class="custom-select" :class="[`custom-select--${size}`, { open: isOpen, disabled }]">
    <div class="select-trigger" @click="toggleDropdown" @keydown.enter.prevent="toggleDropdown"
      @keydown.space.prevent="toggleDropdown" :tabindex="disabled ? -1 : 0" role="combobox" :aria-expanded="isOpen" :aria-disabled="disabled"
      aria-haspopup="listbox">
      <span class="select-value" :class="{ placeholder: !hasValue(modelValue) }">{{ displayText }}</span>
      <span class="select-arrow">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
          stroke-linejoin="round" aria-hidden="true" focusable="false">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </span>
    </div>

    <Teleport to="body">
      <Transition name="dropdown">
        <div v-show="isOpen" ref="dropdownRef" class="select-dropdown" :class="`select-dropdown--${size}`" role="listbox">
          <slot :options="options" :model-value="modelValue" :get-option-value="getOptionValue"
            :get-option-label="getOptionLabel" :is-selected="isSelected" :select-option="selectOption">
            <div v-for="opt in options" :key="getOptionValue(opt)" class="select-option"
              :class="{ selected: modelValue === getOptionValue(opt) }" role="option"
              :aria-selected="modelValue === getOptionValue(opt)" @click="selectOption(opt)">
              {{ getOptionLabel(opt) }}
            </div>
            <div v-if="options.length === 0" class="select-empty">暂无选项</div>
          </slot>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted, provide, reactive } from 'vue';

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '请选择...' },
  valueKey: { type: String, default: 'value' },
  labelKey: { type: String, default: 'label' },
  getLabel: { type: Function, default: null },
  disabled: { type: Boolean, default: false },
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value),
  },
});

const emit = defineEmits(['update:modelValue', 'change']);

const selectRef = ref(null);
const dropdownRef = ref(null);
const isOpen = ref(false);
const instanceId = `custom-select-${Math.random().toString(36).slice(2)}-${Date.now()}`;
const OPEN_EVENT = 'custom-select:open';
const SELECT_CONTEXT_KEY = 'base-select-context';
const slotOptionLabelMap = reactive(new Map());

function hasValue(value) {
  return value !== undefined && value !== null && value !== '';
}

function getOptionValue(opt) {
  return opt[props.valueKey] ?? opt.value ?? opt.id;
}

function getOptionLabel(opt) {
  if (props.getLabel) return props.getLabel(opt);
  return opt[props.labelKey] ?? opt.label ?? opt.name ?? String(opt);
}

function isSelected(opt) {
  return props.modelValue === getOptionValue(opt);
}

function isSelectedValue(value) {
  return props.modelValue === value;
}

function registerSlotOption(option) {
  if (!option || !hasValue(option.value)) return;
  slotOptionLabelMap.set(option.value, option.label ?? String(option.value));
}

function unregisterSlotOption(value) {
  if (!hasValue(value)) return;
  slotOptionLabelMap.delete(value);
}

const displayText = computed(() => {
  if (!hasValue(props.modelValue)) return props.placeholder;
  const found = props.options.find((o) => getOptionValue(o) === props.modelValue);
  if (found) return getOptionLabel(found);
  const slotLabel = slotOptionLabelMap.get(props.modelValue);
  if (slotLabel) return slotLabel;
  return String(props.modelValue);
});

function toggleDropdown() {
  if (props.disabled) return;
  const nextOpen = !isOpen.value;
  isOpen.value = nextOpen;
  if (nextOpen) {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { instanceId } }));
  }
}

function selectOption(opt) {
  const val = getOptionValue(opt);
  emit('update:modelValue', val);
  emit('change', val);
  isOpen.value = false;
}

function selectOptionByValue(value) {
  emit('update:modelValue', value);
  emit('change', value);
  isOpen.value = false;
}

// ── 定位核心 ──────────────────────────────────────────────

function updatePosition() {
  const trigger = selectRef.value;
  const dropdown = dropdownRef.value;
  if (!trigger || !dropdown) return;

  const rect = trigger.getBoundingClientRect();
  const dropdownHeight = dropdown.offsetHeight;
  const viewportHeight = window.innerHeight;
  const GAP = 4;

  // 自动翻转：下方空间不足时显示在上方
  const spaceBelow = viewportHeight - rect.bottom;
  const spaceAbove = rect.top;
  const showAbove = spaceBelow < dropdownHeight + GAP && spaceAbove >= dropdownHeight + GAP;

  dropdown.style.left = `${rect.left + window.scrollX}px`;
  dropdown.style.width = `${rect.width}px`;

  if (showAbove) {
    dropdown.style.top = `${rect.top + window.scrollY - dropdownHeight - GAP}px`;
    dropdown.dataset.placement = 'top';
  } else {
    dropdown.style.top = `${rect.bottom + window.scrollY + GAP}px`;
    dropdown.dataset.placement = 'bottom';
  }
}

// 获取所有可滚动祖先节点
function getScrollableAncestors(el) {
  const ancestors = [];
  let node = el?.parentElement;
  while (node && node !== document.body) {
    const { overflow, overflowY, overflowX } = getComputedStyle(node);
    if (/auto|scroll|overlay/.test(overflow + overflowY + overflowX)) {
      ancestors.push(node);
    }
    node = node.parentElement;
  }
  ancestors.push(window);
  return ancestors;
}

let scrollAncestors = [];
let resizeObserver = null;

function startPositionTracking() {
  scrollAncestors = getScrollableAncestors(selectRef.value);
  scrollAncestors.forEach((el) => el.addEventListener('scroll', updatePosition, { passive: true }));
  window.addEventListener('resize', updatePosition, { passive: true });

  resizeObserver = new ResizeObserver(updatePosition);
  if (selectRef.value) resizeObserver.observe(selectRef.value);
}

function stopPositionTracking() {
  scrollAncestors.forEach((el) => el.removeEventListener('scroll', updatePosition));
  window.removeEventListener('resize', updatePosition);
  scrollAncestors = [];

  resizeObserver?.disconnect();
  resizeObserver = null;
}

// ── 点击外部关闭 ──────────────────────────────────────────

function handleClickOutside(e) {
  const outsideTrigger = selectRef.value && !selectRef.value.contains(e.target);
  const outsideDropdown = dropdownRef.value && !dropdownRef.value.contains(e.target);
  if (outsideTrigger && outsideDropdown) {
    isOpen.value = false;
  }
}

function handleOtherSelectOpen(e) {
  const openedId = e?.detail?.instanceId;
  if (openedId && openedId !== instanceId) {
    isOpen.value = false;
  }
}

onMounted(() => {
  window.addEventListener(OPEN_EVENT, handleOtherSelectOpen);
});

onUnmounted(() => {
  window.removeEventListener(OPEN_EVENT, handleOtherSelectOpen);
  document.removeEventListener('mousedown', handleClickOutside, true);
  stopPositionTracking();
});

watch(isOpen, (open) => {
  if (open) {
    document.addEventListener('mousedown', handleClickOutside, true);
    nextTick(() => {
      updatePosition();
      startPositionTracking();
    });
  } else {
    document.removeEventListener('mousedown', handleClickOutside, true);
    stopPositionTracking();
  }
});

provide(SELECT_CONTEXT_KEY, {
  registerOption: registerSlotOption,
  unregisterOption: unregisterSlotOption,
  selectOption: selectOptionByValue,
  isSelected: isSelectedValue,
});
</script>

<style scoped>
.custom-select {
  position: relative;
  width: 100%;
}

.select-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  font-weight: 400;
  color: #374151;
  background-color: #fff;
  border: 1px solid #e5e6eb;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.custom-select--small .select-trigger {
  height: 28px;
  padding: 0 26px 0 10px;
  font-size: 12px;
}

.custom-select--medium .select-trigger {
  height: 32px;
  padding: 0 28px 0 12px;
  font-size: 14px;
}

.custom-select--large .select-trigger {
  height: 40px;
  padding: 0 30px 0 14px;
  font-size: 15px;
}

.select-trigger:focus {
  outline: none;
}

.custom-select:not(.disabled) .select-trigger:hover {
  border-color: var(--primary, #1677ff);
}

.custom-select.open .select-trigger {
  border-color: var(--primary, #1677ff);
  background-color: #f0f7ff;
  box-shadow: 0 0 0 3px rgba(24, 144, 255, 0.2);
}

.custom-select.disabled .select-trigger {
  background-color: #f5f6f7;
  color: #8f959e;
  border-color: #dee0e3;
  cursor: not-allowed;
}

.select-value {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.custom-select:not(.open) .select-value:empty,
.select-value.placeholder {
  color: #9ca3af;
  font-weight: 400;
}

.custom-select--small .select-value.placeholder {
  font-size: 12px;
}

.custom-select--medium .select-value.placeholder {
  font-size: 14px;
}

.custom-select--large .select-value.placeholder {
  font-size: 15px;
}

.select-arrow {
  position: absolute;
  right: 8px;
  top: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  transform: translateY(-50%);
  line-height: 0;
  flex-shrink: 0;
  color: #6b7280;
  transition: transform 0.2s, color 0.2s;
  pointer-events: none;
}

.custom-select--large .select-arrow {
  right: 10px;
}

.select-arrow svg {
  display: block;
  width: 16px;
  height: 16px;
}

.custom-select.open .select-arrow {
  transform: translateY(-50%) rotate(180deg);
  color: var(--primary, #1677ff);
}
</style>

<style>
.select-empty {
  padding: 12px;
  color: #9ca3af;
  font-size: 14px;
  text-align: center;
}

.select-dropdown {
  position: absolute;
  max-height: 240px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 3000;
  padding: 4px;
}

.select-dropdown--small .select-option {
  padding: 6px 10px;
  font-size: 12px;
}

.select-dropdown--medium .select-option {
  padding: 8px 12px;
  font-size: 14px;
}

.select-dropdown--large .select-option {
  padding: 10px 14px;
  font-size: 15px;
}

.select-dropdown--small .select-empty {
  padding: 10px;
  font-size: 12px;
}

.select-dropdown--medium .select-empty {
  padding: 12px;
  font-size: 14px;
}

.select-dropdown--large .select-empty {
  padding: 14px;
  font-size: 15px;
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.select-dropdown[data-placement="top"].dropdown-enter-from,
.select-dropdown[data-placement="top"].dropdown-leave-to {
  transform: translateY(4px);
}
</style>

<style src="./select-option.css"></style>
