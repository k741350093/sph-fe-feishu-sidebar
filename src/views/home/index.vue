<script setup>
import { message } from "@/components/Message";
import { useRouter } from "vue-router";
import { RefreshCw, BookOpen, Users, Download } from "@lucide/vue";
import { useUser } from "@/stores/user";
import { computed, ref, watch, onMounted, onUnmounted } from "vue";
import BaseCard from "@/components/BaseCard.vue";
import BaseButton from "@/components/BaseButton.vue";
import Alert from "@/components/Alert.vue";
import { bitable, FieldType, DateFormatter, NumberFormatter } from "@lark-base-open/js-sdk";
import { getCollectionConfigByTable, saveCollectionConfig } from "@/api/collectionConfigs";
import { collectVideos } from "@/api/videos";
import BaseCheckbox from "@/components/BaseCheckbox.vue";
import VideoLinkInputs from "./components/VideoLinkInputs.vue";
import Tasks from "@/views/Tasks.vue";
import BaseRadioGroup from "@/components/Radio/BaseRadioGroup.vue";
import BaseRadio from "@/components/Radio/BaseRadio.vue";
import BaseSelect from "@/components/Select/BaseSelect.vue";
function dateValue(value) {
  if (!value) return null;
  // 后端无时区日期按北京时间解析，避免客户端时区影响。
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
    ? value.replace(" ", "T") + "+08:00" : value;
  const timestamp = new Date(normalized).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

const videoFields = [
  {
    name: "视频编号",
    type: FieldType.Text,
    defaultSelected: true,
    required: true,
  },
  {
    name: "视频链接",
    type: FieldType.Text,
    defaultSelected: true,
  },
  {
    name: "发布文案",
    type: FieldType.Text,
    defaultSelected: true,
  },
  {
    name: "博主昵称",
    type: FieldType.Text,
    defaultSelected: true,
  },
  {
    name: "博主头像",
    type: FieldType.Text,
    defaultSelected: true,
  },
  {
    name: "视频封面",
    type: FieldType.Text,
    defaultSelected: true,
  },
  {
    name: "拇指赞",
    type: FieldType.Number,
    property: { formatter: NumberFormatter.INTEGER },
    defaultSelected: true,
  },
  {
    name: "爱心赞",
    type: FieldType.Number,
    property: { formatter: NumberFormatter.INTEGER },
    defaultSelected: true,
  },
  {
    name: "评论数",
    type: FieldType.Number,
    property: { formatter: NumberFormatter.INTEGER },
    defaultSelected: true,
  },
  {
    name: "转发数",
    type: FieldType.Number,
    property: { formatter: NumberFormatter.INTEGER },
    defaultSelected: true,
  },
  {
    name: "发布时间",
    type: FieldType.DateTime,
    defaultSelected: true,
    property: { dateFormat: DateFormatter.DATE_TIME_WITH_HYPHEN },
  },
  {
    name: "数据更新时间",
    type: FieldType.DateTime,
    defaultSelected: true,
    property: { dateFormat: DateFormatter.DATE_TIME_WITH_HYPHEN },
  },
];

// 互动数使用后端换算后的整数字符串。
const FIELD_VALUE_MAP = {
  "视频编号": item => item.shortUri,
  "视频链接": item => item.shortUri ? `https://weixin.qq.com/sph/${item.shortUri}` : null,
  "发布文案": item => item.description,
  "博主昵称": item => item.author?.name,
  "博主头像": item => item.author?.avatar,
  "视频封面": item => item.coverUrl,
  "拇指赞": item => item.thumbUp,
  "爱心赞": item => item.heartLike,
  "评论数": item => item.commentCount,
  "转发数": item => item.forwardCount,
  "发布时间": item => dateValue(item.publishedAt),
  "数据更新时间": item => dateValue(item.fetchedAt),
};
function selectVideoFields(keys) {
  return videoFields.filter(field => field.required || keys.includes(field.name));
}

function fieldDefinitions(keys) {
  return selectVideoFields(keys).map(({ name, type, property }) => ({ name, type, property: property || {} }));
}

function buildVideoRecords(items, keys, metadata) {
  const ids = new Map(metadata.map(field => [field.name, field.id]));
  return items.map(item => {
    const fields = {};
    for (const field of selectVideoFields(keys)) {
      const id = ids.get(field.name);
      if (!id) throw new Error(`缺少字段「${field.name}」`);
      const getValue = FIELD_VALUE_MAP[field.name];
      let value = getValue(item);
      if (value != null && field.type === FieldType.Number) value = Number(value);
      if (value != null) fields[id] = field.type === FieldType.Text ? String(value) : value;
    }
    return { fields };
  });
}

const router = useRouter();
const user = useUser();
const loading = ref(false);
const error = ref("");
async function load(manual = false) {
  loading.value = true;
  error.value = "";
  try {
    await user.refresh();
    if (manual) message.success("余额已刷新");
  } catch (e) {
    error.value = e instanceof Error ? e.message : "操作失败，请重试";
    message.error(error.value);
  } finally {
    loading.value = false;
  }
}
onMounted(load);

const MAX_RECORDS_PER_API = 200;

async function createTable({ name = "视频号数据", fields = [] } = {}) {
  const tables = await bitable.base.getTableMetaList();
  const names = new Set(tables.map(table => table.name));
  let tableName = name;
  let index = 1;
  while (names.has(tableName)) tableName = `${name}${index++}`;
  const { tableId } = await bitable.base.addTable({ name: tableName });
  const table = await bitable.base.getTableById(tableId);
  try {
    const defaults = await table.getFieldMetaList();
    if (fields.length && defaults.length) {
      await table.setField(defaults[0].id, fields[0]);
    }
    await addFields(tableId, fields);
    await bitable.ui.switchToTable(tableId);
  } catch (error) {
    // 表已经创建，交给调用方保留 ID，避免失败重试重复建表。
    error.tableId = tableId;
    error.tableName = tableName;
    throw error;
  }
  return { tableId, tableName };
}

async function addFields(tableId, fields = []) {
  const table = await bitable.base.getTableById(tableId);
  const existing = await table.getFieldMetaList();
  const byName = new Map(existing.map(field => [field.name, field]));
  for (const field of fields) {
    const match = byName.get(field.name);
    if (match && match.type !== field.type) {
      throw new Error(`字段「${field.name}」类型不匹配，请修改字段类型或选择其他表格`);
    }
  }
  for (const field of fields) {
    if (byName.has(field.name)) continue;
    const id = await table.addField({ ...field, property: field.property || {} });
    byName.set(field.name, { ...field, id });
  }
  return table.getFieldMetaList();
}

/** 读取全部记录；options 可传 viewId、filter、sort 等 SDK 查询参数。 */
async function getRecords(tableId, options = {}) {
  const table = await bitable.base.getTableById(tableId);
  const records = [];
  let pageToken = options.pageToken;
  do {
    const page = await table.getRecords({ ...options, pageSize: MAX_RECORDS_PER_API, pageToken });
    records.push(...page.records);
    if (!page.hasMore) return records;
    if (!page.pageToken || page.pageToken === pageToken) throw new Error("读取表格记录分页异常");
    pageToken = page.pageToken;
  } while (true);
}

async function writeRecords(tableId, records, method) {
  if (!Array.isArray(records)) throw new Error("表格记录必须为数组");
  const table = await bitable.base.getTableById(tableId);
  const ids = [];
  for (let i = 0; i < records.length; i += MAX_RECORDS_PER_API) {
    ids.push(...await table[method](records.slice(i, i + MAX_RECORDS_PER_API)));
  }
  return ids;
}

/** records: [{ fields: { [fieldId]: value } }]，每批最多 200 条。 */
async function addRecords(tableId, records = []) {
  return writeRecords(tableId, records, "addRecords");
}

/** records: [{ recordId, fields: { [fieldId]: value } }]。 */
async function updateRecords(tableId, records = []) {
  return writeRecords(tableId, records, "setRecords");
}

// 文本字段读取时可能返回富文本片段，写入时则使用字符串。
function getVideoId(value) {
  const text = Array.isArray(value) ? value.map(segment => segment.text || "").join("") : value;
  return text == null ? "" : String(text).trim();
}

async function loadVideoRecordIndex(tableId, fieldId) {
  const records = await getRecords(tableId);
  const index = new Map();
  for (const record of records) {
    const videoId = getVideoId(record.fields[fieldId]);
    if (!videoId) continue;
    const ids = index.get(videoId) || [];
    ids.push(record.recordId);
    index.set(videoId, ids);
  }
  return index;
}

async function saveVideoRecords(tableId, records, fieldId, recordIndex) {
  const uniqueRecords = new Map();
  for (const record of records) {
    const videoId = getVideoId(record.fields[fieldId]);
    if (!videoId) throw new Error("视频编号不能为空，无法匹配表格记录");
    uniqueRecords.set(videoId, record);
  }
  const toAdd = [];
  const toUpdate = [];
  for (const [videoId, record] of uniqueRecords) {
    const ids = recordIndex.get(videoId);
    if (ids?.length) {
      // 已有重复编号时同步更新这些记录，不再新增重复行。
      toUpdate.push(...ids.map(recordId => ({ recordId, fields: record.fields })));
    } else {
      toAdd.push([videoId, record]);
    }
  }
  for (let offset = 0; offset < toUpdate.length; offset += MAX_RECORDS_PER_API) {
    const batch = toUpdate.slice(offset, offset + MAX_RECORDS_PER_API);
    await updateRecords(tableId, batch);
    updatedCount.value += batch.length;
  }
  for (let offset = 0; offset < toAdd.length; offset += MAX_RECORDS_PER_API) {
    const batch = toAdd.slice(offset, offset + MAX_RECORDS_PER_API);
    const ids = await addRecords(tableId, batch.map(([, record]) => record));
    if (ids.length !== batch.length) throw new Error("新增记录返回数量异常，请核对目标表");
    addedCount.value += batch.length;
    batch.forEach(([videoId], index) => recordIndex.set(videoId, [ids[index]]));
  }
}

const feishuTables = ref([]);
const tableMode = ref("new");
const selectedTable = ref("");
const inputItems = ref([""]);
const continueOnError = ref(false);
// 在此配置可选择的采集字段：key、label、defaultSelected。
const fields = videoFields;
const createdTable = ref(null);
const selectedFields = ref(fields.filter((field) => field.defaultSelected).map((field) => field.name));

const baseToken = ref("");
const configId = ref("");
const tableName = ref("");
const configLoading = ref(false);
const configBusy = ref(false);
const configReady = ref(false);
const configError = ref("");
const configMessage = ref("");
let loadVersion = 0;

function resetInputs() {
  inputItems.value = [""];
  continueOnError.value = false;
  selectedFields.value = fields.filter(field => field.defaultSelected).map(field => field.name);
}

async function loadTableConfig() {
  const version = ++loadVersion;
  createdTable.value = null;
  configId.value = "";
  tableName.value = "";
  configError.value = "";
  configMessage.value = "";
  configReady.value = false;
  configLoading.value = false;
  resetInputs();
  if (!baseToken.value) return;
  if (tableMode.value === "new") {
    configReady.value = true;
    return;
  }
  const tableId = selectedTable.value;
  if (!tableId) return;
  configLoading.value = true;
  try {
    const config = await getCollectionConfigByTable({ baseToken: baseToken.value, tableId });
    // 快速切换表格时，旧响应不能覆盖当前表单。
    if (version !== loadVersion) return;
    if (config?.id) {
      configId.value = config.id;
      tableName.value = config.tableName;
      inputItems.value = config.inputItems.length ? [...config.inputItems] : [""];
      selectedFields.value = fields.filter(field => field.required || config.selectedFields.includes(field.name)).map(field => field.name);
      continueOnError.value = config.continueOnError;
      message.success("已加载采集配置");
    } else {
      configMessage.value = "未找到该表的采集配置，请选择已配置的表格或使用新建表格。";
      return;
    }
    configReady.value = true;
  } catch (err) {
    if (version !== loadVersion) return;
    configError.value = err instanceof Error ? err.message : "配置加载失败";
    message.error(configError.value);
  } finally {
    if (version === loadVersion) configLoading.value = false;
  }
}

watch([tableMode, selectedTable, baseToken], loadTableConfig);
onUnmounted(() => { loadVersion++; });

async function initializeBase() {
  try {
    const selection = await bitable.base.getSelection();
    if (!selection.baseId) throw new Error("无法获取当前多维表格，请在飞书插件中重试");
    baseToken.value = selection.baseId;
  } catch (err) {
    configError.value = err instanceof Error ? err.message : "初始化失败";
    message.error(configError.value);
  }
}

async function persistConfig() {
  const target = tableMode.value === "existing"
    ? feishuTables.value.find(table => table.id === selectedTable.value) : createdTable.value;
  if (!target) throw new Error("请选择有效的目标数据表或先创建表格");
  if (tableMode.value === "existing" && !configId.value) throw new Error("未找到该表的采集配置，不能保存或采集");
  const table = await bitable.base.getTableById(target.id);
  const latestName = await table.getName();
  target.name = latestName;
  const cached = feishuTables.value.find(item => item.id === target.id);
  if (cached) cached.name = latestName;
  const config = {
    baseToken: baseToken.value, collectionType: "VIDEO",
    targetTableId: target.id, tableName: latestName,
    inputItems: [...inputItems.value],
    selectedFields: [...selectedFields.value], continueOnError: continueOnError.value,
  };
  const saved = await saveCollectionConfig(configId.value, config);
  configId.value = saved.id;
  tableName.value = saved.tableName;
}

async function saveConfig() {
  if (tableMode.value !== "existing" || !configId.value) return;
  if (collecting.value || configBusy.value || configLoading.value || !configReady.value) return;
  configError.value = "";
  configMessage.value = "";
  const targetTable = feishuTables.value.find(table => table.id === selectedTable.value);
  if (tableMode.value === "existing" && !targetTable) {
    configError.value = "请选择有效的目标数据表";
    message.error(configError.value);
    return;
  }
  configBusy.value = true;
  try {
    await persistConfig();
    message.success("配置已保存");
  } catch (err) {
    configError.value = err instanceof Error ? err.message : "配置保存失败";
    message.error(configError.value);
  } finally {
    configBusy.value = false;
  }
}


const collecting = ref(false);
const stopRequested = ref(false);
const collectionError = ref("");
const collectionStatus = ref("");
const collectionTotal = ref(0);
const processedCount = ref(0);
const successCount = ref(0);
const addedCount = ref(0);
const updatedCount = ref(0);
const failedCount = ref(0);
const chargedCredits = ref(0);
const writeError = ref("");
const duplicateCount = ref(0);
const progressType = computed(() => {
  if (collectionError.value || writeError.value) return "error";
  if (collecting.value) return stopRequested.value ? "warning" : "info";
  if (collectionStatus.value === "已停止" || failedCount.value > 0) return "warning";
  return "success";
});
const batchSize = 5;
let disposed = false;

function prepareInputs() {
  const seen = new Set();
  const inputs = [];
  let duplicates = 0;
  for (const value of inputItems.value) {
    const input = value.trim();
    if (!input) continue;
    let shortUri = /^[A-Za-z0-9_-]{1,128}$/.test(input) ? input : null;
    if (!shortUri) {
      try {
        const url = new URL(input);
        const match = url.pathname.match(/^\/sph\/([A-Za-z0-9_-]{1,128})\/?$/);
        // 用同一分享码合并链接与裸码，跨批次也只采集一次。
        if (url.protocol === "https:" && url.hostname === "weixin.qq.com"
          && !url.username && !url.password && !url.port && match
          && /^https:\/\/weixin\.qq\.com(?:\/)/i.test(input)) shortUri = match[1];
      } catch {
        // 无效输入仍提交后端，计入失败结果，不影响后续采集。
      }
    }
    if (shortUri && seen.has(shortUri)) {
      duplicates++;
      continue;
    }
    if (shortUri) seen.add(shortUri);
    inputs.push(shortUri || input);
  }
  return { inputs, duplicates };
}

async function startCollection() {
  if (tableMode.value === "existing" && !configId.value) {
    message.error("请选择已配置的表格，或使用新建表格");
    return;
  }
  if (collecting.value || configBusy.value || configLoading.value || !configReady.value) return;
  const { inputs, duplicates } = prepareInputs();
  collectionError.value = "";
  if (!inputs.length) {
    collectionError.value = "请填写视频链接或分享码";
    message.error(collectionError.value);
    return;
  }
  collecting.value = true;
  stopRequested.value = false;
  collectionTotal.value = inputs.length;
  duplicateCount.value = duplicates;
  processedCount.value = 0;
  successCount.value = 0;
  addedCount.value = 0;
  updatedCount.value = 0;
  failedCount.value = 0;
  chargedCredits.value = 0;
  writeError.value = "";
  collectionStatus.value = "正在采集";
  let targetTableId;
  let metadata;
  let videoIdField;
  let recordIndex;

  try {
    const definitions = fieldDefinitions(selectedFields.value);
    collectionStatus.value = "正在创建或检查表格字段";
    if (tableMode.value === "new" && !createdTable.value) {
      try {
        const result = await createTable({ name: tableName.value || "视频号数据", fields: definitions });
        createdTable.value = { id: result.tableId, name: result.tableName };
      } catch (error) {
        if (error.tableId) createdTable.value = { id: error.tableId, name: error.tableName };
        throw error;
      }
      await loadFeishuTables();
    }
    targetTableId = tableMode.value === "existing" ? selectedTable.value : createdTable.value.id;
    metadata = await addFields(targetTableId, definitions);
    videoIdField = metadata.find(field => field.name === "视频编号")?.id;
    if (!videoIdField) throw new Error("缺少视频编号字段");
    collectionStatus.value = "正在读取已有视频编号";
    recordIndex = await loadVideoRecordIndex(targetTableId, videoIdField);
    await persistConfig();
  } catch (err) {
    collectionStatus.value = "表格准备失败";
    collectionError.value = err instanceof Error ? err.message : "表格准备失败";
    message.error(collectionError.value);
    collecting.value = false;
    return;
  }

  try {
    for (let offset = 0; offset < inputs.length; offset += batchSize) {
      if (stopRequested.value || disposed) break;
      collectionStatus.value = "正在采集";
      const batch = inputs.slice(offset, offset + batchSize);
      // 当前接口无跨请求幂等记录，不中止或自动重试已提交批次。
      const result = await collectVideos(batch);
      user.balance = result.balance;
      if (disposed) return;
      processedCount.value += batch.length;
      successCount.value += result.successCount;
      failedCount.value += result.failedCount;
      chargedCredits.value += result.chargedCredits;
      try {
        const records = buildVideoRecords(result.items, selectedFields.value, metadata);
        if (records.length) {
          await saveVideoRecords(targetTableId, records, videoIdField, recordIndex);
        }
      } catch (err) {
        collectionStatus.value = "表格写入中断";
        writeError.value = (err instanceof Error ? err.message : "写入失败")
          + "。本批数据已采集并扣点，写入状态可能不确定，请先核对目标表，避免重复采集或写入。";
        message.error(writeError.value);
        break;
      }
      duplicateCount.value += result.duplicateCount;
    }
    if (!disposed && !writeError.value) {
      collectionStatus.value = processedCount.value === inputs.length ? "采集完成" : "已停止";
      const summary = `${collectionStatus.value}，成功 ${successCount.value} 条，失败 ${failedCount.value} 条`;
      if (failedCount.value) message.warning(summary);
      else message.success(summary);
    }
  } catch (err) {
    if (!disposed) {
      collectionStatus.value = "采集已中断";
      collectionError.value = (err instanceof Error ? err.message : "采集请求失败")
        + "。已完成批次不会自动重试；本批次可能已执行或扣点，请核对余额及流水，勿直接重复提交。";
      message.error(collectionError.value);
      // 余额刷新失败不覆盖原始采集错误，也不重发采集请求。
      try { await user.refresh(); } catch { if (!disposed) message.warning("余额刷新失败，请稍后重试"); }
    }
  } finally {
    collecting.value = false;
  }
}

function stopCollection() {
  stopRequested.value = true;
  collectionStatus.value = "正在停止，等待当前批次完成";
}

onUnmounted(() => {
  disposed = true;
  stopRequested.value = true;
});

// 加载飞书表格列表
const loadFeishuTables = async () => {
  try {
    const res = await bitable.base.getTableMetaList()
    feishuTables.value = res.map((table) => ({
      id: table.id,
      name: table.name
    }))
  } catch (err) {
    console.error('加载表格列表失败:', err)
    message.error('加载飞书表格列表失败，请重试')
  }
}

onMounted(() => {
  loadFeishuTables()
  initializeBase()
})
</script>

<template>
  <div class="page">
    <BaseCard class="balance-card" shadow="never" border>
      <div class="balance-header">
        <h2 class="balance-title">我的点数</h2>
        <BaseButton text icon :loading="loading" aria-label="刷新余额" @click="load(true)">
          <RefreshCw :size="16" />
        </BaseButton>
      </div>
      <div class="balance-main">
        <div class="balance-info">
          <p class="balance" aria-live="polite">
            <span class="balance-value">{{ user.balance === null ? "—" : user.balance }}</span>
            <span class="balance-label">可用点数</span>
          </p>
          <p v-if="user.expireTime" class="balance-expiry" :title="'有效期至 ' + user.expireTime">
            有效期至 {{ user.expireTime.slice(0, 10) }}
          </p>
        </div>
        <BaseButton class="recharge-button" type="primary" @click="router.push('/plans')">
          购买点数
        </BaseButton>
      </div>
      <div class="balance-footer">
        <span class="usage-note">每条数据消耗 <strong>1</strong> 点</span>
        <nav class="link-group" aria-label="帮助与支持">
          <a href="https://ncnusox72hp7.feishu.cn/wiki/JoWVwWcL8i4dC3k3URccLvI3nTb" target="_blank"
            rel="noopener noreferrer">
            <BookOpen :size="16" aria-hidden="true" />说明文档
          </a>
          <a href="" target="_blank" rel="noopener noreferrer">
            <Users :size="16" aria-hidden="true" />用户群
          </a>
        </nav>
      </div>
    </BaseCard>

    <BaseCard shadow="never" border>
      <div class="stack compact">
        <BaseRadioGroup v-model="tableMode" :disabled="configBusy || collecting" name="table-destination"
          aria-label="写入表格方式">
          <BaseRadio value="new">新建表格</BaseRadio>
          <BaseRadio value="existing">使用已有表格</BaseRadio>
        </BaseRadioGroup>
        <p v-if="tableMode === 'new'" class="description">
          开始时自动创建数据表
        </p>
        <BaseSelect v-if="tableMode === 'existing'" v-model="selectedTable" :options="feishuTables" value-key="id"
          label-key="name" :disabled="configBusy || collecting" placeholder="请选择已有数据表" />
        <p v-if="configLoading" class="description" role="status">正在读取该表的采集配置…</p>
        <BaseButton v-if="configError" text :disabled="configBusy || configLoading || collecting"
          @click="baseToken ? loadTableConfig() : initializeBase()">重新加载配置</BaseButton>
        <p v-if="configMessage" class="description" role="status">{{ configMessage }}</p>
      </div>
    </BaseCard>

    <BaseCard shadow="never" border>
      <fieldset class="collection-inputs stack" :disabled="configBusy || configLoading || collecting || !configReady">
        <VideoLinkInputs v-model="inputItems" :disabled="configBusy || configLoading || collecting || !configReady" />
        <section class="stack compact" aria-label="字段选择">
          <h3 class="field-label">选择需要的字段</h3>
          <div v-if="fields.length" class="field-grid">
            <BaseCheckbox v-for="field in fields" :key="field.name" v-model="selectedFields" :value="field.name"
              :disabled="field.required">
              {{ field.name }}
            </BaseCheckbox>
          </div>
          <p v-else class="description">字段配置待开放</p>
        </section>
      </fieldset>
      <template #footer>
        <div class="stack compact">
          <BaseButton v-if="tableMode === 'existing'" width="100%" :loading="configBusy"
            :disabled="configLoading || collecting || !configReady || !configId" @click="saveConfig">保存配置</BaseButton>
          <BaseButton :type="collecting ? 'danger' : 'primary'" width="100%"
            :disabled="collecting ? stopRequested : (configBusy || configLoading || !configReady)"
            @click="collecting ? stopCollection() : startCollection()">
            <Download v-if="!collecting" :size="16" />{{ collecting ? (stopRequested ? '正在停止…' : '停止采集') : '开始获取数据' }}
          </BaseButton>
        </div>
      </template>
    </BaseCard>

    <Tasks :config-id="configId" />

    <Alert v-if="collectionStatus || collectionError || writeError" :type="progressType" show-icon
      :message="collectionStatus === '采集完成' ? `新增 ${addedCount} 条 · 更新 ${updatedCount} 条 · 失败 ${failedCount} 条` : (collectionStatus ? collectionStatus + ' · ' + processedCount + ' / ' + collectionTotal : collectionError)">
      <p v-if="collectionStatus && (collectionError || writeError)" class="progress-summary">{{ collectionError ||
        writeError }}</p>
    </Alert>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--section-gap);
  padding: var(--page-padding);
}

.balance-header,
.balance-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.balance-title {
  color: #646a73;
  font-size: 14px;
  font-weight: 500;
}

.balance-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #f0f2f5;
  font-size: 12px;
  line-height: 1.5;
}

.usage-note {
  color: #8f959e;
}

.usage-note strong {
  color: #646a73;
  font-weight: 500;
}

.link-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 16px;
}

.link-group a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 0;
  color: #646a73;
  border-radius: var(--radius);
  white-space: nowrap;
  transition: color 0.15s ease;
}

.link-group a:hover {
  color: var(--primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.balance-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.balance {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
}

.balance-value {
  color: #1f2329;
  font-size: 30px;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.balance-label {
  color: #8f959e;
  font-size: 12px;
}

.recharge-button {
  flex-shrink: 0;
}

.balance-notes {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
  color: #8f959e;
  font-size: 12px;
  line-height: 1.5;
}

.balance-expiry {
  color: #8f959e;
  font-size: 12px;
  line-height: 1.5;
}

.balance-error {
  margin-top: 12px;
}

.collection-inputs {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}

.field-label {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 360px) {
  .field-grid {
    grid-template-columns: 1fr;
  }
}

.progress-summary {
  margin: 4px 0 0;
  font-size: 12px;
  overflow-wrap: anywhere;
}
</style>
