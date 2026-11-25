<script setup>
import { ref, computed, nextTick, watch, onMounted, onUnmounted, useId } from 'vue';

const props = defineProps({
  modelValue: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  clearable: { type: Boolean, default: true },
  placeholder: { type: String, default: '请选择时间' },
});
const emit = defineEmits(['update:modelValue', 'change']);
const panelId = useId();
const trigger = ref(null);
const panel = ref(null);
const opened = ref(false);
const position = ref({});
const hour = ref('00');
const minute = ref('00');
const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const valid = computed(() => /^([01]\d|2[0-3]):[0-5]\d$/.test(props.modelValue));

function updatePosition() {
  if (!opened.value || !trigger.value || !panel.value) return;
  const rect = trigger.value.getBoundingClientRect();
  const height = panel.value.offsetHeight;
  const width = Math.min(Math.max(rect.width, 200), window.innerWidth - 16);
  const top = rect.bottom + height + 4 <= window.innerHeight
    ? rect.bottom + 4 : Math.max(8, rect.top - height - 4);
  position.value = {
    top: top + 'px',
    left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + 'px',
    width: width + 'px',
  };
}

async function toggle() {
  if (props.disabled) return;
  if (opened.value) { close(); return; }
  [hour.value, minute.value] = valid.value ? props.modelValue.split(':') : ['00', '00'];
  opened.value = true;
  await nextTick();
  updatePosition();
  panel.value?.querySelectorAll('.is-selected').forEach(button => {
    button.parentElement.scrollTop = button.offsetTop - button.parentElement.offsetTop;
  });
  panel.value?.querySelector('.is-selected')?.focus({ preventScroll: true });
}

function close(restoreFocus = false) {
  opened.value = false;
  if (restoreFocus) trigger.value?.focus();
}

function confirm() {
  if (props.disabled) return;
  const value = hour.value + ':' + minute.value;
  emit('update:modelValue', value);
  if (value !== props.modelValue) emit('change', value);
  close(true);
}

function clear() {
  if (props.disabled) return;
  emit('update:modelValue', '');
  emit('change', '');
  close(true);
}

function onOutside(event) {
  if (!trigger.value?.contains(event.target) && !panel.value?.contains(event.target)) close();
}

function onKeydown(event) {
  if (opened.value && event.key === 'Escape') { event.preventDefault(); close(true); }
}

watch(() => props.disabled, disabled => { if (disabled) close(); });
onMounted(() => {
  document.addEventListener('pointerdown', onOutside);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('scroll', updatePosition, true);
  window.addEventListener('resize', updatePosition);
});
onUnmounted(() => {
  document.removeEventListener('pointerdown', onOutside);
  document.removeEventListener('keydown', onKeydown);
  window.removeEventListener('scroll', updatePosition, true);
  window.removeEventListener('resize', updatePosition);
});
</script>

<template>
  <div class="time-input-wrap">
    <button ref="trigger" type="button" class="time-trigger" :class="{ 'is-open': opened, 'is-empty': !valid }"
      :disabled="disabled" aria-label="选择时间" aria-haspopup="dialog" :aria-expanded="opened"
      :aria-controls="opened ? panelId : undefined" @click="toggle">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      <span class="time-value">{{ valid ? modelValue : placeholder }}</span>
    </button>
    <button v-if="clearable && modelValue && !disabled" type="button" class="time-clear" aria-label="清除时间" title="清除时间"
      @click="clear">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" aria-hidden="true">
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    </button>
  </div>
  <Teleport to="body">
    <div v-if="opened" :id="panelId" ref="panel" class="time-panel" :style="position" role="dialog" aria-label="选择时分">
      <div class="time-head"><span>时</span><span>分</span></div>
      <div class="time-columns">
        <div class="time-column" role="group" aria-label="小时">
          <button v-for="value in hours" :key="value" type="button" :class="{ 'is-selected': hour === value }"
            :aria-pressed="hour === value" :aria-label="value + '时'" @click="hour = value">{{ value }}</button>
        </div>
        <div class="time-column" role="group" aria-label="分钟">
          <button v-for="value in minutes" :key="value" type="button" :class="{ 'is-selected': minute === value }"
            :aria-pressed="minute === value" :aria-label="value + '分'" @click="minute = value">{{ value }}</button>
        </div>
      </div>
      <div class="time-footer">
        <span>{{ hour }}:{{ minute }}</span>
        <div class="time-footer-actions">
          <button type="button" class="time-cancel" @click="close(true)">取消</button>
          <button type="button" @click="confirm">确定</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.time-input-wrap {
  position: relative;
  width: 100%;
}

.time-clear {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #8f959e;
  cursor: pointer;
}

.time-clear:hover {
  background: #f0f2f5;
  color: #41464f;
}

.time-footer-actions {
  display: flex;
  gap: 6px;
}

.time-trigger {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  width: 100%;
  height: 32px;
  padding: 0 36px 0 12px;
  border: 1px solid #e5e6eb;
  border-radius: 6px;
  background: #fff;
  color: #1f2329;
  font-size: 14px;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.time-trigger svg {
  display: block;
  flex-shrink: 0;
  color: #8f959e;
}

.time-value {
  display: flex;
  align-items: center;
  height: 20px;
  line-height: 20px;
  min-width: 0;
}

.time-trigger.is-empty {
  color: #9ca3af;
}

.time-trigger:hover:not(:disabled),
.time-trigger.is-open {
  border-color: var(--primary, #1677ff);
}

.time-trigger:disabled {
  background: #f5f6f7;
  color: #8f959e;
  cursor: not-allowed;
}

.time-panel {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  border: 1px solid #e5e8ed;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 6px 24px rgb(31 35 41 / 14%);
  overflow: hidden;
  color: #1f2329;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

.time-head {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 8px 0;
  text-align: center;
  color: #8f959e;
  font-size: 12px;
  border-bottom: 1px solid #f0f2f5;
}

.time-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.time-column {
  position: relative;
  height: min(180px, 40dvh);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px;
  scrollbar-width: thin;
}

.time-column+.time-column {
  border-left: 1px solid #f0f2f5;
}

.time-column button {
  display: block;
  width: 100%;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.time-column button:hover {
  background: #f5f7fa;
}

.time-column button.is-selected {
  background: #edf4ff;
  color: #1456c7;
  font-weight: 600;
}

.time-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-top: 1px solid #f0f2f5;
  color: #646a73;
}

.time-footer button {
  border: 0;
  border-radius: 4px;
  padding: 4px 12px;
  background: var(--primary, #1677ff);
  color: #fff;
  cursor: pointer;
}

.time-footer button:hover {
  background: var(--primary-hover, #4096ff);
}

.time-footer .time-cancel {
  background: #f0f2f5;
  color: #41464f;
}

.time-footer .time-cancel:hover {
  background: #e5e8ed;
}

.time-clear:focus-visible,
.time-panel button:focus-visible {
  outline: 2px solid var(--primary, #1677ff);
  outline-offset: -2px;
}
</style>
