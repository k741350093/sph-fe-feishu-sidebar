<script setup>
import { ref, watch } from "vue";
import { Plus, X } from "@lucide/vue";
import { message } from "@/components/Message";
import BaseInput from "@/components/BaseInput.vue";
import BaseButton from "@/components/BaseButton.vue";

const links = defineModel({ type: Array, default: () => [""] });
const props = defineProps({ disabled: { type: Boolean, default: false } });
let nextId = 0;
const rows = ref([]);

watch(links, values => {
  const items = values.length ? values : [""];
  if (items.length === rows.value.length && items.every((value, index) => value === rows.value[index].value)) return;
  rows.value = items.map(value => ({ id: nextId++, value }));
}, { immediate: true });

function syncLinks() {
  links.value = rows.value.map(row => row.value);
}

function updateRow(id, value) {
  if (props.disabled) return;
  const row = rows.value.find(row => row.id === id);
  if (!row) return;
  row.value = value;
  syncLinks();
}

function addRow() {
  if (props.disabled) return;
  rows.value.push({ id: nextId++, value: "" });
  syncLinks();
}

function pasteInputs(event, id) {
  event.preventDefault();
  if (props.disabled) return;
  const text = event.clipboardData?.getData("text/plain") || "";
  // 从分享文案中提取 HTTP(S) 链接，忽略分享码和其他文字。
  const lines = text.match(/https?:\/\/[^\s"'<>，。；、！？“”‘’（）【】《》,;!?]+/gi) || [];
  if (!lines.length) return;
  const index = rows.value.findIndex(row => row.id === id);
  if (index < 0) return;
  const seen = new Set(rows.value.map(row => row.value.trim()).filter(Boolean));
  const uniqueLinks = lines.filter(link => {
    if (seen.has(link)) return false;
    seen.add(link);
    return true;
  });
  const addedCount = uniqueLinks.length;
  const filteredCount = lines.length - addedCount;
  if (!addedCount) {
    message.info(`新增 0 条链接，过滤 ${filteredCount} 条重复链接，粘贴的链接全部重复`);
    return;
  }
  const row = rows.value[index];
  // 空输入框接收第一条新链接，已有内容保留，其余新链接插入后方。
  if (!row.value.trim()) row.value = uniqueLinks.shift();
  rows.value.splice(index + 1, 0, ...uniqueLinks.map(value => ({ id: nextId++, value })));
  syncLinks();
  message.success(`新增 ${addedCount} 条链接，过滤 ${filteredCount} 条重复链接`);
}

function clearInputs() {
  if (props.disabled) return;
  rows.value = [{ id: rows.value[0].id, value: "" }];
  syncLinks();
}

function removeRow(id) {
  if (props.disabled) return;
  if (rows.value.length === 1)
    rows.value[0].value = "";
  else
    rows.value = rows.value.filter((row) => row.id !== id);
  syncLinks();
}
</script>

<template>
  <fieldset class="link-inputs stack compact" :disabled="disabled">
    <div class="input-heading">
      <label :for="'link-' + rows[0].id" class="field-label">视频链接</label>
      <BaseButton type="danger" text size="small"
        :disabled="disabled || (rows.length === 1 && !rows[0].value)" @click="clearInputs">清空</BaseButton>
    </div>
    <div v-for="(row, index) in rows" :key="row.id" class="input-row">
      <span class="input-index">{{ index + 1 }}</span>
      <BaseInput :id="'link-' + row.id" :model-value="row.value" @update:model-value="updateRow(row.id, $event)" :aria-label="'第' + (index + 1) + '条视频链接'"
        placeholder="请输入视频链接，支持多行粘贴" class="link-input" autocomplete="off"
        @paste="pasteInputs($event, row.id)" />
      <BaseButton text icon :aria-label="'删除第' + (index + 1) + '条输入'" @click="removeRow(row.id)">
        <X :size="16" />
      </BaseButton>
    </div>
    <BaseButton @click="addRow">
      <Plus :size="16" />添加一条
    </BaseButton>
  </fieldset>
</template>

<style scoped>
.link-inputs {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}

.input-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.field-label {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.6;
}

.input-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.input-index {
  color: #8f959e;
  font-size: 12px;
  min-width: 10px;
}

.link-input {
  flex: 1;
  min-width: 0;
}
</style>
