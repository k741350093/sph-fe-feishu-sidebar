<script setup>
import { message } from "@/components/Message";
import { ref, watch, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { ChevronLeft, LoaderCircle } from "@lucide/vue";
import { getPlanList } from "@/api/plans";
import { createOrder, getOrderDetail, payOrder, cancelOrder } from "@/api/orders";
import { money, number } from "@/utils/format";
import BaseButton from "@/components/BaseButton.vue";
import BaseModal from "@/components/Modal/BaseModal.vue";
import Alert from "@/components/Alert.vue";
import PageHeader from "@/components/PageHeader.vue";
import QRCode from "qrcode";
import { useUser } from "@/stores/user";

const router = useRouter();
const user = useUser();
const plans = ref([]);
const busy = ref("");
const purchaseError = ref("");
const order = ref(null);
const loading = ref(false);
const error = ref("");
const paymentVisible = ref(false);
const qrCode = ref("");
const checking = ref(false);
let pollTimer;
let disposed = false;
let viewVersion = 0;

function storageKey() { return "wechat-payment:" + user.user?.id; }
function clearSavedOrder() { sessionStorage.removeItem(storageKey()); }
function stopPolling() { clearTimeout(pollTimer); }

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const [items] = await Promise.all([getPlanList(), user.refresh()]);
    if (disposed) return;
    plans.value = items;
    const saved = sessionStorage.getItem(storageKey());
    if (saved && /^[a-f0-9]{32}$/.test(saved)) {
      try {
        order.value = await getOrderDetail(saved);
        if (order.value.status !== "PENDING") clearSavedOrder();
      } catch (e) { if (!disposed) { purchaseError.value = "恢复订单失败：" + e.message; message.error(purchaseError.value); } }
    }
  } catch (e) {
    error.value = e.message || "操作失败，请重试";
    message.error(error.value);
  } finally { loading.value = false; }
}
onMounted(load);

function schedulePoll() {
  stopPolling();
  if (disposed || !paymentVisible.value || order.value?.status !== "PENDING") return;
  pollTimer = setTimeout(() => checkPayment(), 5000);
}
watch(paymentVisible, visible => { if (visible && qrCode.value) schedulePoll(); else stopPolling(); });
onUnmounted(() => { disposed = true; viewVersion++; stopPolling(); });

async function checkPayment(manual = false) {
  if (!order.value || checking.value || disposed) return;
  stopPolling();
  const orderNo = order.value.orderNo;
  const version = viewVersion;
  checking.value = true;
  purchaseError.value = "";
  try {
    const current = await getOrderDetail(orderNo);
    if (disposed || version !== viewVersion) return;
    order.value = current;
    if (current.status === "PAID") {
      clearSavedOrder();
      qrCode.value = "";
      message.success("支付成功，点数已到账");
      try { await user.refresh(); }
      catch { if (!disposed && version === viewVersion) { purchaseError.value = "支付成功，余额刷新失败，可返回首页刷新余额。"; message.warning(purchaseError.value); } }
    } else if (current.status === "CLOSED") {
      clearSavedOrder();
      qrCode.value = "";
      if (manual) message.info("订单已关闭");
    } else { if (manual) message.info("订单尚未支付" ); schedulePoll(); }
  } catch (e) {
    if (!disposed && version === viewVersion) {
      purchaseError.value = e.message + "，请稍后点击刷新支付状态，无需重新下单。";
      message.error(purchaseError.value);
    }
  } finally { checking.value = false; }
}

async function showPayment() {
  if (!order.value || disposed) return;
  const version = ++viewVersion;
  stopPolling();
  purchaseError.value = "";
  qrCode.value = "";
  paymentVisible.value = true;
  try {
    // 支付状态未知时先查单，读取本地回调处理状态，继续使用原订单。
    const current = await getOrderDetail(order.value.orderNo);
    if (disposed || version !== viewVersion) return;
    order.value = current;
    if (current.status !== "PENDING") {
      clearSavedOrder();
      if (current.status === "PAID") await user.refresh();
      return;
    }
    const payment = await payOrder(current.orderNo);
    const image = await QRCode.toDataURL(payment.codeUrl, { width: 240, margin: 2, errorCorrectionLevel: "M" });
    if (disposed || version !== viewVersion) return;
    qrCode.value = image;
    schedulePoll();
  } catch (e) {
    if (!disposed && version === viewVersion) {
      stopPolling();
      purchaseError.value = e.message + "。请查询原订单状态后再继续支付。";
      message.error(purchaseError.value);
    }
  }
}

async function buy(plan) {
  if (busy.value || checking.value) return;
  busy.value = plan.id;
  purchaseError.value = "";
  try {
    if (order.value?.status !== "PENDING") {
      order.value = await createOrder(plan.id);
      sessionStorage.setItem(storageKey(), order.value.orderNo);
    }
    if (!disposed) await showPayment();
  } catch (e) {
    purchaseError.value = e.message;
    message.error(purchaseError.value);
  } finally { busy.value = ""; }
}

async function resumePayment() {
  if (busy.value || checking.value) return;
  busy.value = "resume";
  try { await showPayment(); } finally { busy.value = ""; }
}
async function handleCancel() {
  if (!order.value || busy.value || checking.value || disposed) return;
  busy.value = "cancel";
  stopPolling();
  const version = ++viewVersion;
  purchaseError.value = "";
  try {
    const current = await cancelOrder(order.value.orderNo);
    if (disposed || version !== viewVersion) return;
    order.value = current;
    qrCode.value = "";
    clearSavedOrder();
    message.success("订单已取消");
  } catch (e) {
    if (!disposed && version === viewVersion) { purchaseError.value = e.message; message.error(purchaseError.value); }
  } finally { busy.value = ""; }
}
</script>
<template>
  <div class="plans-layout">
  <PageHeader title="点数套餐" :on-back="() => router.push('/')" />
  <div class="plans-page">
    <div class="balance-card">
      <span class="balance-label">当前可用点数</span>
      <span class="balance-amount">
        <strong>{{ user.balance == null ? '—' : number(user.balance) }}</strong>
        <span>点</span>
      </span>
    </div>

    <div v-if="loading" class="state-panel" role="status">正在加载点数套餐…</div>
    <div v-else-if="error" class="state-panel" role="alert">
      <p>套餐加载失败，请重试</p>
      <button class="retry-button" type="button" @click="load">重新加载</button>
    </div>
    <template v-else>

      <div v-if="order?.status === 'PENDING'" class="pending-order">
        <span>有一笔待支付订单：{{ order.planName }}</span>
        <div class="order-actions">
          <BaseButton type="primary" text size="small" :disabled="!!busy || checking" @click="resumePayment">
            支付订单
          </BaseButton>
          <BaseButton type="danger" text size="small" :loading="busy === 'cancel'" :disabled="!!busy || checking"
            @click="handleCancel">取消订单
          </BaseButton>
        </div>
      </div>
      <Alert v-if="purchaseError && !paymentVisible" type="error" :message="purchaseError" />
      <div v-if="!plans.length" class="state-panel">暂无可购买的点数套餐</div>
      <article v-for="plan in plans" :key="plan.id" class="plan-card" :aria-label="plan.name">
        <div class="plan-heading">
          <h2 class="plan-name">{{ plan.name }}</h2>
          <span class="validity-badge">{{ plan.days }} 天有效</span>
        </div>
        <div class="plan-details">
          <p class="credits-label">套餐点数</p>
          <div class="credits-display">
            <span class="credits-value">{{ number(plan.credits) }}</span>
            <span class="credits-unit">点</span>
          </div>
          <p v-if="plan.description" class="plan-description">{{ plan.description }}</p>
        </div>
        <div class="plan-purchase">
          <div class="price-block">
            <span class="price-currency">¥</span>
            <span class="price-value">{{ money(plan.priceFen) }}</span>
          </div>
          <BaseButton type="primary" :disabled="!!busy || checking" :aria-busy="busy === plan.id"
            :aria-label="'购买' + plan.name" @click="buy(plan)">
            <span v-if="busy === plan.id" class="button-spinner" aria-hidden="true"></span>
            {{ busy === plan.id ? '创建订单中…' : '购买' }}
          </BaseButton>
        </div>
      </article>
    </template>

    <BaseModal v-model="paymentVisible" title="微信扫码支付" width="min(400px, calc(100vw - 40px))">
      <div class="payment-content">
        <template v-if="order">
          <p class="payment-plan">{{ order.planName }}</p>
          <p class="payment-amount">¥{{ money(order.amountFen) }}</p>
          <p v-if="order.status === 'PAID'" class="payment-success" role="status">支付成功，点数已到账</p>
          <p v-else-if="order.status === 'CLOSED'" role="status">订单已取消，可以关闭弹窗后重新购买。</p>
          <template v-else>
            <div class="payment-qr-frame" :class="{ 'is-placeholder': !qrCode }" :aria-busy="!qrCode && !purchaseError">
              <img v-if="qrCode" :src="qrCode" class="payment-qr" alt="请使用微信扫描此二维码支付" width="220" height="220" />
              <div v-else class="payment-qr-placeholder" role="status">
                <LoaderCircle v-if="!purchaseError" class="qr-loading-icon" :size="24" aria-hidden="true" />
                <span>{{ purchaseError ? '二维码暂不可用' : '正在加载二维码…' }}</span>
              </div>
            </div>
            <p class="payment-note">{{ qrCode ? '请使用微信扫一扫' : (purchaseError ? '请刷新状态或重新打开支付' : '请稍候，即将显示支付二维码') }}</p>
          </template>
          <p class="payment-note">订单号：{{ order.orderNo }}</p>
        </template>
        <Alert v-if="purchaseError" type="error" :message="purchaseError" />
      </div>
      <template #footer>
        <BaseButton @click="paymentVisible = false">关闭</BaseButton>
        <BaseButton v-if="order?.status === 'PENDING'" type="danger" :loading="busy === 'cancel'"
          :disabled="!!busy || checking" @click="handleCancel">取消订单</BaseButton>
        <BaseButton v-if="order?.status === 'PENDING'" type="primary" :loading="checking" :disabled="!!busy"
          @click="checkPayment(true)">查询支付状态</BaseButton>
      </template>
    </BaseModal>
  </div>
  </div>
</template>

<style scoped>
.plans-layout { min-height: 100dvh; background: var(--page-background); }
.plans-page {
  display: flex;
  flex-direction: column;
  gap: var(--section-gap);
  padding: var(--page-padding);
}

.plans-nav {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  min-height: 28px;
}

.back-button {
  justify-self: start;
  padding: 0 8px 0 4px;
}

.plans-title {
  margin: 0;
  color: #1f2329;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
}

.balance-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 16px;
  border: 1px solid #e1e8f3;
  border-radius: var(--radius-card);
  background: var(--card-background);
}

.balance-info {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.balance-label {
  color: #727d8e;
  font-size: 14px;
}

.balance-amount {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  color: #264b7c;
}

.balance-amount strong {
  font-size: 24px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.balance-amount span {
  font-size: 12px;
}

.plan-card {
  min-width: 0;
  overflow: hidden;
  background: var(--card-background);
  border: 1px solid #e1e8f3;
  border-radius: var(--radius-card);
  transition: border-color 0.18s;
}

.plan-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 16px;
  background: var(--card-background);
  border-bottom: 1px solid #e1eafa;
}

.plan-name {
  min-width: 0;
  color: #264b7c;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.validity-badge {
  color: #5c7ba5;
  font-size: 12px;
  line-height: 1.5;
}

.plan-details {
  min-width: 0;
  padding: 16px;
  text-align: center;
}

.credits-label {
  color: #8290a4;
  font-size: 12px;
  letter-spacing: 1px;
}

.credits-display {
  display: flex;
  align-items: baseline;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.credits-value {
  min-width: 0;
  color: #203a5e;
  font-size: 30px;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.credits-unit {
  color: #8290a4;
  font-size: 12px;
}

.plan-description {
  margin-top: 8px;
  color: #7b8798;
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.plan-purchase {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0 16px;
  padding: 16px 0;
  border-top: 1px solid #eef1f6;
}

.price-block {
  min-width: 0;
  text-align: center;
  color: #1f2937;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.price-currency {
  margin-right: 2px;
  font-size: 14px;
  font-weight: 600;
}

.price-value {
  font-size: 24px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.purchase-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-shrink: 0;
  min-width: 0;
  max-width: 100%;
  min-height: 40px;
  padding: 8px;
  border: 0;
  border-radius: 8px;
  color: #fff;
  background: var(--primary);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.18s;
}

.purchase-button:hover:not(:disabled) {
  background: var(--primary-hover);
}

.purchase-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.purchase-button[aria-busy="true"] {
  opacity: 0.8;
  cursor: wait;
}

.button-spinner {
  width: 13px;
  height: 13px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.state-panel {
  padding: 32px 16px;
  text-align: center;
  color: #7a8493;
  background: var(--card-background);
  border: 1px solid #e4e9f1;
  border-radius: var(--radius-card);
  font-size: 14px;
  line-height: 1.5;
}

.retry-button {
  margin-top: 12px;
  padding: 6px 12px;
  border: 1px solid #d9e5f7;
  border-radius: var(--radius);
  background: #f5f9ff;
  color: var(--primary);
  cursor: pointer;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (hover: hover) {
  .plan-card:hover {
    border-color: #b9d3f8;
  }
}

@media (max-width: 360px) {
  .plan-heading {
    padding: 12px;
  }

  .plan-details {
    padding: 12px;
  }

  .plan-purchase {
    margin: 0 12px;
  }
}

@media (prefers-reduced-motion: reduce) {

  .plan-card,
  .purchase-button {
    transition: none;
  }

  .button-spinner,
  .qr-loading-icon {
    animation: none;
  }
}

.pending-order {
  padding: 12px;
  border: 1px solid #d9e5f7;
  border-radius: 8px;
  background: #f5f9ff;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.order-actions {
  gap: 16px;
  flex-wrap: wrap;
  display: flex;
  align-items: center;
}

.payment-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-height: 65dvh;
  overflow-y: auto;
}

.payment-plan {
  font-size: 14px;
  font-weight: 600;
}

.payment-amount {
  font-size: 24px;
  font-weight: 600;
}

.payment-qr-frame {
  width: 220px;
  max-width: 100%;
  aspect-ratio: 1;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: var(--radius-card);
  background: var(--card-background);
}

.payment-qr-frame.is-placeholder {
  border: 1px dashed #d9e2ef;
  background: #f6f8fc;
}

.payment-qr {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.payment-qr-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 100%;
  padding: 16px;
  color: #8290a4;
  font-size: 12px;
  text-align: center;
}

.qr-loading-icon {
  color: #5a8ed6;
  animation: spin 1s linear infinite;
}

.payment-note {
  color: #8290a4;
  font-size: 12px;
  overflow-wrap: anywhere;
  text-align: center;
}

.payment-success {
  color: #16803c;
  font-weight: 600;
}
</style>
