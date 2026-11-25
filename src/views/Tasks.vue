<script setup>
import { computed, ref, watch, onMounted, onUnmounted } from "vue";
import { useRoute } from "vue-router";
import { bitable } from "@lark-base-open/js-sdk";
import BaseCollapse from "@/components/BaseCollapse.vue";
import { CircleHelp } from "@lucide/vue";
import { date as formatDate } from "@/utils/format";
import BaseButton from "@/components/BaseButton.vue";
import BaseSelect from "@/components/Select/BaseSelect.vue";
import BaseInput from "@/components/BaseInput.vue";
import BaseTimePicker from "@/components/BaseTimePicker.vue";
import BaseSwitch from "@/components/BaseSwitch.vue";
import BaseModal from "@/components/Modal/BaseModal.vue";
import Alert from "@/components/Alert.vue";
import { message } from "@/components/Message";

import tokenGuideImage from "@/assets/base-token-guide.png";
import { listCollectionConfigs } from "@/api/collectionConfigs";
import { getSchedule, listScheduledTasks, saveSchedule, deleteScheduledTask } from "@/api/task";

const intervalOptions = [
  { label: "1 小时", value: 60 },
  { label: "6 小时", value: 360 },
  { label: "12 小时", value: 720 },
  { label: "24 小时", value: 1440 },
];

const props = defineProps({
  configId: { type: String, default: "" },
});

const expanded = ref(false);
const route = useRoute();
const baseToken = ref("");
const tasks = ref([]);
const currentTableIds = ref([]);
const sortedTasks = computed(() => {
  const isInCurrentBase = task => task.baseToken === baseToken.value
    && currentTableIds.value.includes(task.targetTableId);
  return [...tasks.value].sort((a, b) => Number(isInCurrentBase(b)) - Number(isInCurrentBase(a)));
});
const configs = ref([]);
const loading = ref(false);
const busy = ref("");
const creating = ref(false);
const error = ref("");
const editor = ref(false);
const tokenHelpVisible = ref(false);
const formSaving = ref(false);
const selectedConfig = ref("");
const editingTaskId = ref("");
const deleting = ref(null);
let version = 0;
let disposed = false;
let pollTimer;
let listRequest = null;
let loadFailureNotified = false;
const names = { RUNNING: "执行中", SUCCESS: "执行成功", PARTIAL: "部分失败", FAILED: "执行失败", STOPPED: "已停止", INTERRUPTED: "执行中断" };

function schedulePoll() {
  clearTimeout(pollTimer);
  if (!disposed && !document.hidden) pollTimer = setTimeout(() => load(true), 5000);
}

function load(silent = false) {
  if (disposed) return Promise.resolve();
  if (listRequest) return listRequest;
  clearTimeout(pollTimer);
  listRequest = fetchTasks(silent).finally(() => {
    listRequest = null;
    schedulePoll();
  });
  return listRequest;
}

function onVisibilityChange() {
  clearTimeout(pollTimer);
  if (!document.hidden) load(true);
}

async function fetchTasks(silent) {
  const current = ++version;
  if (!silent) loading.value = true;
  error.value = "";
  try {
    const [result, selection, tables] = await Promise.all([
      listScheduledTasks(),
      bitable.base.getSelection(),
      bitable.base.getTableMetaList(),
    ]);
    if (current !== version || disposed) return;
    tasks.value = result;
    baseToken.value = selection.baseId;
    currentTableIds.value = tables.map(table => table.id);
    loadFailureNotified = false;
  } catch (e) {
    if (current === version && !disposed) {
      error.value = e instanceof Error ? e.message : "任务加载失败";
      if (!silent || !loadFailureNotified) message.error(error.value);
      loadFailureNotified = true;
    }
  } finally {
    if (current === version && !disposed) loading.value = false;
  }
}

async function openCreate() {
  if (creating.value || editor.value) return;
  creating.value = true;
  error.value = "";
  try {
    if (!baseToken.value) {
      const selection = await bitable.base.getSelection();
      if (!selection.baseId) throw new Error("无法获取当前多维表格，请在飞书插件中打开");
      baseToken.value = selection.baseId;
    }
    const items = [];
    for (let configPage = 1; ; configPage++) {
      const result = await listCollectionConfigs({ baseToken: baseToken.value, page: configPage, size: 100 });
      if (disposed) return;
      items.push(...result.records);
      if (items.length >= result.total || !result.records.length) break;
    }
    configs.value = items.filter(item => item.targetTableId).map(item => ({
      ...item,
      label: item.tableName || item.targetTableId,
    }));
    const preferredConfigId = props.configId || route.query.configId;
    selectedConfig.value = configs.value.some(item => item.id === preferredConfigId)
      ? preferredConfigId : configs.value[0]?.id ?? "";
    editingTaskId.value = "";
    editor.value = true;
  } catch (e) {
    if (!disposed) message.error(e instanceof Error ? e.message : "采集配置加载失败");
  } finally { creating.value = false; }
}

async function openTable(task) {
  const selection = await bitable.base.getSelection();
  if (selection.baseId === task.baseToken) {
    await bitable.ui.switchToTable(task.targetTableId);
  } else {
    const url = `https://ncnusox72hp7.feishu.cn/base/${task.baseToken}?table=${task.targetTableId}`;
    window.open(url, "_blank");
  }
}

function edit(task) {
  editingTaskId.value = task.id;
  configs.value = [{ id: task.configId, label: task.tableName }];
  selectedConfig.value = task.configId;
  editor.value = true;
}

async function toggle(task) {
  busy.value = task.id;
  error.value = "";
  try {
    await saveSchedule(task.id, {
      intervalMinutes: task.intervalMinutes, startTime: task.startTime, enabled: !task.enabled, accessToken: null,
    });
    if (disposed) return;
    message.success(task.enabled ? "任务已暂停" : "任务已启用");
    await load();
  } catch (e) {
    if (!disposed) message.error(e instanceof Error ? e.message : "任务状态修改失败");
  } finally { busy.value = ""; }
}

async function remove() {
  const task = deleting.value;
  deleting.value = null;
  if (!task) return;
  busy.value = task.id;
  error.value = "";
  try {
    await deleteScheduledTask(task.id);
    if (disposed) return;
    message.success("任务已删除");
    await load();
  } catch (e) {
    if (!disposed) message.error(e instanceof Error ? e.message : "任务删除失败");
  } finally { busy.value = ""; }
}

const formInterval = ref(1440);
const formStartTime = ref("");
const formEnabled = ref(true);
const formToken = ref("");
const formTask = ref(null);
const formLoading = ref(false);
const formLoaded = ref(false);
const canSaveForm = computed(() => editor.value && !!selectedConfig.value && formLoaded.value && !formLoading.value && !formSaving.value);
const formDisabled = computed(() => formLoading.value || formSaving.value || !formLoaded.value);

let formVersion = 0;

function applyForm(value) {
  formTask.value = value;
  formInterval.value = value?.intervalMinutes ?? 1440;
  formStartTime.value = value?.startTime ?? new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  formEnabled.value = value?.enabled ?? true;
  formToken.value = "";
}

async function loadForm() {
  const current = ++formVersion;
  if (!editor.value) { formLoaded.value = false; return; }
  formLoaded.value = false;
  formLoading.value = true;
  applyForm(null);
  if (!selectedConfig.value) { formLoading.value = false; return; }
  if (!editingTaskId.value) { formLoaded.value = true; formLoading.value = false; return; }
  try {
    const result = await getSchedule(editingTaskId.value);
    if (current !== formVersion) return;
    applyForm(result);
    formLoaded.value = true;
  } catch (e) {
    if (current === formVersion) message.error(e instanceof Error ? e.message : "定时任务加载失败");
  } finally {
    if (current === formVersion) formLoading.value = false;
  }
}

async function saveForm() {
  if (!canSaveForm.value) return;
  // JSON 数字受浏览器整数精度限制，不额外规定业务频率上限。
  const minutes = formInterval.value;
  if (!Number.isSafeInteger(minutes) || minutes <= 0) {
    message.error("请选择有效的执行间隔");
    return;
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(formStartTime.value)) {
    message.error('请选择有效的开始时间');
    return;
  }
  const token = formToken.value.trim();
  if (!token && !formTask.value?.tokenConfigured) {
    message.error("请填写多维表格授权码");
    return;
  }
  const current = formVersion;
  const id = editingTaskId.value;
  formSaving.value = true;

  try {
    const result = await saveSchedule(id, {
      configId: selectedConfig.value, intervalMinutes: minutes, startTime: formStartTime.value, enabled: formEnabled.value, accessToken: token || null,
    });
    if (current !== formVersion) return;
    applyForm(result);
    saved();
  } catch (e) {
    if (current === formVersion) message.error(e instanceof Error ? e.message : "定时任务保存失败");
  } finally {
    formSaving.value = false;

  }
}

watch(() => [editor.value, selectedConfig.value, editingTaskId.value], loadForm);

function saved() {
  editor.value = false;
  message.success("定时任务已保存");
  load();
}

function closeEditor() {
  if (!formSaving.value) editor.value = false;
}

onMounted(async () => {
  document.addEventListener("visibilitychange", onVisibilityChange);
  await load();
  if (!disposed && !error.value && route.query.configId) {
    expanded.value = true;
    await openCreate();
  }
});
onUnmounted(() => {
  disposed = true;
  version++;
  formVersion++;
  clearTimeout(pollTimer);
  document.removeEventListener("visibilitychange", onVisibilityChange);
});
</script>

<template>
  <BaseCollapse v-model="expanded">
    <template #title>
      <span style="font-size: 1.2rem;">⏰ 定时任务</span>
    </template>

    <div class="task-page stack">
      <div class="task-toolbar">
        <BaseButton type="primary" :disabled="creating || editor" @click="openCreate">新增任务</BaseButton>
      </div>

      <p v-if="loading" role="status" class="description">正在加载任务…</p>
      <div v-else-if="!error && !tasks.length" class="task-empty">
        <p>暂无定时任务</p>
      </div>

      <article v-for="task in sortedTasks" :key="task.id" class="task-card" :class="{ 'is-enabled': task.enabled }"
        :aria-busy="busy === task.id">
        <header class="task-heading">
          <h3>{{ task.tableName }}</h3>
          <span :class="['task-status', { active: task.enabled }]">{{ task.status === 'RUNNING' ? (task.enabled ?
            '执行中' :
            '正在停止') : task.enabled ? '已启用' : '已暂停' }}</span>
        </header>
        <dl class="task-details">
          <div>
            <dt>执行间隔</dt>
            <dd>{{intervalOptions.find(option => option.value === task.intervalMinutes)?.label ?? '—'}}</dd>
          </div>
          <div>
            <dt>开始时间</dt>
            <dd>{{ task.startTime ? task.startTime : '未设置' }}</dd>
          </div>
          <div>
            <dt>上次完成时间</dt>
            <dd>{{ task.lastFinishedAt ? formatDate(task.lastFinishedAt) : '暂无执行记录' }}</dd>
          </div>
          <div>
            <dt>下次执行时间</dt>
            <dd>{{ task.status === 'RUNNING' ? (task.enabled ? '本次结束后安排' : '已暂停后续执行') : !task.enabled ? '已暂停' :
              task.nextRunAt ? formatDate(task.nextRunAt) : '待安排' }}</dd>
          </div>
          <div>
            <dt>执行结果</dt>
            <dd
              :class="['task-result', { success: task.status === 'SUCCESS', failed: ['FAILED', 'INTERRUPTED'].includes(task.status), warning: task.status === 'PARTIAL' }]">
              {{ names[task.status] || task.status || '尚未执行' }}
            </dd>
          </div>
        </dl>
        <p v-if="task.lastError" class="task-error" :class="{ warning: task.status === 'PARTIAL' }" role="status">{{
          task.lastError }}</p>
        <footer class="task-footer">
          <p v-if="task.status === 'RUNNING'" class="task-hint">暂停并结束后可删除</p>
          <div class="task-actions">
            <button type="button" class="task-button" @click="openTable(task)">跳转到数据表</button>
            <button type="button" class="task-button task-button--toggle"
              :disabled="!!busy || loading || creating || editor || (task.status === 'RUNNING' && !task.enabled)"
              @click="toggle(task)">{{ task.enabled ? '禁用' : '启用' }}</button>
            <button type="button" class="task-button" :disabled="!!busy || loading || creating || editor"
              @click="edit(task)">编辑</button>
            <button type="button" class="task-button task-button--danger"
              :disabled="!!busy || loading || creating || editor || task.status === 'RUNNING'"
              @click="deleting = task">删除</button>
          </div>
        </footer>
      </article>

      <BaseModal :model-value="!!deleting" title="删除定时任务" :content="`确定删除「${deleting?.tableName ?? ''}」的定时任务吗？`"
        confirm-text="确定" @cancel="deleting = null" @confirm="remove" />

      <BaseModal :model-value="editor" :title="editingTaskId ? '编辑定时任务' : '新增定时任务'"
        width="min(520px, calc(100vw - 32px))" :show-close="!formSaving" @cancel="closeEditor">
        <div v-if="editor" class="task-form stack compact">
          <label>
            <span>已有配置</span>
            <BaseSelect v-model="selectedConfig" :options="configs" value-key="id" label-key="label"
              :disabled="formSaving || !!editingTaskId" />
          </label>
          <p v-if="formLoading" role="status">正在加载定时任务…</p>
          <label>
            <span>执行间隔</span>
            <BaseSelect v-model="formInterval" :options="intervalOptions"
              :disabled="formDisabled || formTask?.status === 'RUNNING'" />
          </label>
          <div class="task-field">
            <span>开始时间</span>
            <BaseTimePicker v-model="formStartTime" :disabled="formDisabled || formTask?.status === 'RUNNING'" />
          </div>
          <div class="task-field">
            <div class="token-label">
              <label for="task-base-token">多维表格授权码</label>
              <BaseButton text icon size="small" title="如何获取授权码" aria-label="如何获取授权码" @click="tokenHelpVisible = true">
                <CircleHelp :size="16" aria-hidden="true" />
              </BaseButton>
            </div>
            <BaseInput input-id="task-base-token" v-model="formToken" type="password" autocomplete="new-password"
              :disabled="formDisabled || formTask?.status === 'RUNNING'"
              :placeholder="formTask?.tokenConfigured ? '留空保留原授权码' : '请输入授权码'" />
          </div>

          <div class="task-enabled-row">
            <span class="task-enabled-title">启用状态</span>
            <BaseSwitch class="task-enabled-switch" v-model="formEnabled" :disabled="formDisabled">
              <span class="task-enabled-label">启用状态</span>
            </BaseSwitch>
          </div>
          <Alert v-if="formTask?.lastError" type="warning" :message="formTask.lastError" />
          <p v-if="formTask?.status === 'RUNNING'" class="description">执行中，仅可暂停</p>
        </div>
        <template #footer>
          <BaseButton :disabled="formSaving" @click="closeEditor">取消</BaseButton>
          <BaseButton type="primary" :loading="formSaving" :disabled="!canSaveForm" @click="saveForm">保存
          </BaseButton>
        </template>
      </BaseModal>

      <BaseModal v-model="tokenHelpVisible" title="如何获取多维表格授权码" width="min(680px, calc(100vw - 32px))">
        <img class="token-guide-image" :src="tokenGuideImage" alt="获取授权码步骤：点击多维表格右上角插件图标，选择自定义插件，点击获取授权码，启用授权码并复制填写。" />
        <template #footer>
          <BaseButton @click="tokenHelpVisible = false">关闭</BaseButton>
        </template>
      </BaseModal>
    </div>
  </BaseCollapse>
</template>

<style scoped>
.task-toolbar {
  display: flex;
  justify-content: flex-end;
}

.task-page {
  gap: var(--section-gap);
}

.task-card {
  min-width: 0;
  padding: 16px;
  border: 1px solid #e5e8ed;
  border-radius: 12px;
  background: linear-gradient(135deg, #f5f7fa 0%, #fcfdff 65%, #f0f3f8 100%);
  box-shadow: 0 3px 12px rgb(31 35 41 / 4%);
}

.task-card.is-enabled {
  border-color: #cddfff;
  background: linear-gradient(135deg, #edf4ff 0%, #f8fbff 65%, #eaf2ff 100%);
  box-shadow: 0 3px 12px rgb(20 86 199 / 6%);
}

.task-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.task-heading h3 {
  min-width: 0;
  margin: 0;
  color: #1f2329;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.task-status {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 20px;
  background: #f2f3f5;
  color: #646a73;
  font-size: 12px;
  line-height: 1.5;
}

.task-status::before {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  content: '';
}

.task-status.active {
  color: #1456c7;
  background: #edf4ff;
}

.task-details {
  display: grid;
  gap: 10px;
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
}

.task-details>div {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 12px;
}

.task-details dt {
  color: #8f959e;
}

.task-details dd {
  min-width: 0;
  margin: 0;
  color: #41464f;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}

.task-result.success {
  color: #16803c;
}

.task-result.failed {
  color: #d92d20;
}

.task-result.warning {
  color: #ad6800;
}

.task-error {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 6px;
  background: #fff2f0;
  color: #b42318;
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.task-error.warning {
  background: #fff8e8;
  color: #946000;
}

.task-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #f0f2f5;
}

.task-hint {
  flex: 1 1 120px;
  color: #8f959e;
  font-size: 12px;
}

.task-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.task-button {
  padding: 5px 12px;
  border: 1px solid #e5e8ed;
  border-radius: 6px;
  background: #fff;
  color: #41464f;
  font-size: 13px;
  line-height: 20px;
  cursor: pointer;
  transition: background-color 150ms, border-color 150ms;
}

.task-button:hover:not(:disabled) {
  border-color: #b8c0cc;
  background: #f6f7f9;
}

.task-button--toggle {
  border-color: #d6e5ff;
  background: #edf4ff;
  color: #1456c7;
}

.task-button--toggle:hover:not(:disabled) {
  border-color: #a6c6ff;
  background: #e0edff;
}

.task-button--danger {
  color: #c42b28;
}

.task-button--danger:hover:not(:disabled) {
  border-color: #ffc9c5;
  background: #fff2f0;
}

.task-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.task-empty {
  padding: 28px 12px;
  border: 1px dashed #dfe3e9;
  border-radius: 12px;
  background: #fafbfc;
  text-align: center;
  color: #646a73;
  font-size: 14px;
}

.task-empty span {
  display: block;
  margin-top: 6px;
  color: #8f959e;
  font-size: 12px;
}

@media (max-width: 360px) {
  .task-card {
    padding: 12px;
  }

  .task-heading {
    flex-wrap: wrap;
    gap: 8px;
  }

  .task-details>div {
    grid-template-columns: 76px minmax(0, 1fr);
    gap: 8px;
  }
}

.task-form>label:not(.base-switch),
.task-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.task-enabled-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.task-enabled-title { font-size: 14px; font-weight: 500; }

.task-enabled-switch { flex-shrink: 0; gap: 0; }
.task-enabled-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.token-guide-image {
  display: block;
  width: 100%;
  height: auto;
}

.token-label {
  display: flex;
  align-items: center;
  gap: 4px;
}
</style>
