<template>
  <Modal
    :open="open"
    :footer="null"
    :width="820"
    wrap-class-name="points-purchase-wrap"
    destroy-on-close
    @cancel="handleClose"
  >
    <template #title>
      <div class="points-purchase__title-bar">
        <span>购买积分</span>
        <span class="points-purchase__balance">
          当前可用积分 <strong>{{ formatPoints(points) }}</strong>
        </span>
      </div>
    </template>

    <div class="points-purchase">
      <div v-if="loadingPackages" class="points-purchase__loading">
        <Spin />
      </div>

      <template v-else>
        <!-- 图1 三档暗黑鎏金积分包卡片 -->
        <div class="points-purchase__cards">
          <button
            v-for="pkg in packages"
            :key="pkg.id"
            type="button"
            class="points-purchase__card"
            :class="{ 'points-purchase__card--active': pkg.id === selectedId }"
            @click="selectPackage(pkg.id)"
          >
            <div class="points-purchase__card-header">
              <div class="points-purchase__card-name">{{ pkg.name }}</div>
              <span v-if="hasDiscount(pkg)" class="points-purchase__card-discount">
                {{ formatDiscount(pkg) }}
              </span>
            </div>
            <div class="points-purchase__card-price">
              <span class="points-purchase__card-currency">¥</span>
              <span class="points-purchase__card-amount">{{ formatPrice(pkg.priceYuan) }}</span>
              <span v-if="hasDiscount(pkg)" class="points-purchase__card-original">
                ¥{{ formatPrice(pkg.originalPriceYuan ?? 0) }}
              </span>
            </div>
            <div class="points-purchase__card-points">{{ formatPoints(pkg.points) }} 积分</div>
            <div class="points-purchase__card-divider" />
          </button>
        </div>

        <!-- 支付宝扫码支付区 -->
        <div v-if="selectedPackage" class="points-purchase__checkout">
          <div class="points-purchase__summary">
            <div class="points-purchase__summary-row">
              <span class="points-purchase__summary-label">已选套餐</span>
              <span class="points-purchase__summary-val">{{ selectedPackage.name }}</span>
            </div>
            <div class="points-purchase__summary-row">
              <span class="points-purchase__summary-label">到账积分</span>
              <span class="points-purchase__summary-val points-purchase__summary-val--gold">
                +{{ formatPoints(selectedPackage.points) }} 积分
              </span>
            </div>
            <div class="points-purchase__summary-row">
              <span class="points-purchase__summary-label">支付方式</span>
              <span class="points-purchase__channel-badge">支付宝扫码</span>
            </div>
            <div class="points-purchase__summary-row">
              <span class="points-purchase__summary-label">应付金额</span>
              <span class="points-purchase__summary-amount-wrap">
                <template v-if="hasDiscount(selectedPackage)">
                  <span class="points-purchase__summary-discount">
                    {{ formatDiscount(selectedPackage) }} · 立省 ¥{{ savedYuan(selectedPackage) }}
                  </span>
                  <span class="points-purchase__summary-original">
                    ¥ {{ formatPrice(selectedPackage.originalPriceYuan ?? 0) }}
                  </span>
                </template>
                <span class="points-purchase__summary-amount">
                  ¥ {{ formatPrice(selectedPackage.priceYuan) }}
                </span>
              </span>
            </div>

            <label class="points-purchase__agree">
              <Checkbox v-model:checked="agreed" />
              <span>
                我已阅读并同意
                <a href="/Agreement" target="_blank" rel="noreferrer">《积分充值服务协议》</a>
              </span>
            </label>

            <Button
              type="primary"
              size="large"
              block
              class="points-purchase__pay-btn"
              :loading="creatingOrder"
              :disabled="!agreed || !selectedPackage"
              @click="handleStartAlipay"
            >
              {{ payUrl ? '刷新支付宝二维码' : '立即支付宝支付' }}
            </Button>

            <p v-if="errorMsg" class="points-purchase__error">{{ errorMsg }}</p>
            <p class="points-purchase__tip">
              温馨提示：积分充值后即时到账，不可转赠或提现；如有支付异常请稍等数秒自动同步或联系客服。
            </p>
          </div>

          <div class="points-purchase__qr-box">
            <div class="points-purchase__qr-stage">
              <Spin v-if="creatingOrder" />
              <template v-else-if="payUrl">
                <div class="points-purchase__qr-paper">
                  <iframe
                    v-if="!orderExpired"
                    :src="payUrl"
                    class="points-purchase__qr-frame"
                    title="支付宝扫码支付"
                    scrolling="no"
                    referrerpolicy="no-referrer"
                  />
                  <div v-else class="points-purchase__qr-expired">已失效</div>
                </div>
                <p class="points-purchase__qr-status" :class="{ 'points-purchase__qr-status--expired': orderExpired }">
                  {{ orderExpired ? '二维码已失效，请重新点击支付' : '请打开支付宝扫一扫完成支付' }}
                </p>
                <a
                  v-if="!orderExpired"
                  :href="payUrl"
                  target="_blank"
                  rel="noreferrer"
                  class="points-purchase__cashier-link"
                >
                  二维码未显示？在新窗口打开
                </a>
                <p v-if="orderNo" class="points-purchase__order-no">订单号：{{ orderNo }}</p>
              </template>
              <div v-else class="points-purchase__qr-placeholder">
                <p>选择上方积分包后</p>
                <p>点击左侧按钮生成支付宝二维码</p>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { Modal, Spin, Button, Checkbox, message } from 'ant-design-vue'
import {
  getPointPackages,
  createPointRechargeOrder,
  getPointRechargeOrder,
  type PointRechargePackage,
} from '@/pages/pricing/api/pointRecharge'

const FALLBACK_PACKAGES: PointRechargePackage[] = [
  { id: 1, code: 'points_200', name: '200积分包', priceFen: 2000, priceYuan: 20, points: 200 },
  { id: 2, code: 'points_8400', name: '8400积分包', priceFen: 59800, priceYuan: 598, points: 8400 },
  { id: 3, code: 'points_28100', name: '28100积分包', priceFen: 199900, priceYuan: 1999, points: 28100 },
]

const props = defineProps<{
  open: boolean
  points: number
}>()

const emit = defineEmits<{
  close: []
  paid: []
}>()

const loadingPackages = ref(false)
const packages = ref<PointRechargePackage[]>([])
const selectedId = ref<number>(0)
const agreed = ref(true)
const creatingOrder = ref(false)
const payUrl = ref('')
const orderNo = ref('')
const orderExpired = ref(false)
const errorMsg = ref('')

let pollTimer: ReturnType<typeof setTimeout> | null = null

const selectedPackage = computed(
  () => packages.value.find((item) => item.id === selectedId.value) ?? null,
)

function formatPrice(yuan: number): string {
  return Number(yuan || 0).toFixed(2)
}

function formatPoints(val: number): string {
  return Math.round(Number(val || 0)).toLocaleString('en-US')
}

function hasDiscount(pkg: PointRechargePackage | null | undefined): boolean {
  if (!pkg) return false
  return Number(pkg.originalPriceFen ?? 0) > Number(pkg.priceFen ?? 0)
}

function formatDiscount(pkg: PointRechargePackage): string {
  const rate = Number(pkg.discountRate)
  if (Number.isFinite(rate) && rate > 0 && rate < 10) {
    return `${Number(rate.toFixed(2))}折`
  }
  const orig = Number(pkg.originalPriceFen ?? 0)
  const price = Number(pkg.priceFen ?? 0)
  if (orig > price && price > 0) {
    const computed = Math.min(9.9, Math.max(0.1, Number(((price * 10) / orig).toFixed(1))))
    return `${computed}折`
  }
  return ''
}

function savedYuan(pkg: PointRechargePackage): string {
  const orig = Number(pkg.originalPriceYuan ?? 0)
  const price = Number(pkg.priceYuan ?? 0)
  return Math.max(0, orig - price).toFixed(2)
}

function stopPolling() {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
}

function resetOrderState() {
  stopPolling()
  payUrl.value = ''
  orderNo.value = ''
  orderExpired.value = false
  errorMsg.value = ''
}

async function fetchPackages() {
  loadingPackages.value = true
  try {
    const list = await getPointPackages()
    packages.value = list?.length ? list : FALLBACK_PACKAGES
  } catch {
    packages.value = FALLBACK_PACKAGES
  } finally {
    selectedId.value = packages.value[0]?.id ?? 0
    loadingPackages.value = false
  }
}

function selectPackage(id: number) {
  if (selectedId.value === id) return
  selectedId.value = id
  resetOrderState()
}

async function pollOrderStatus(targetOrderNo: string) {
  if (!props.open || orderNo.value !== targetOrderNo) return
  try {
    const order = await getPointRechargeOrder(targetOrderNo, true)
    if (orderNo.value !== targetOrderNo) return
    if (order.status === 'PAID') {
      stopPolling()
      message.success(`支付成功，已到账 ${formatPoints(order.points)} 积分`)
      resetOrderState()
      emit('paid')
      emit('close')
      return
    }
    if (order.status === 'CLOSED') {
      stopPolling()
      orderExpired.value = true
      return
    }
    pollTimer = setTimeout(() => void pollOrderStatus(targetOrderNo), 3000)
  } catch {
    pollTimer = setTimeout(() => void pollOrderStatus(targetOrderNo), 5000)
  }
}

async function handleStartAlipay() {
  if (!selectedPackage.value || !agreed.value || creatingOrder.value) return
  resetOrderState()
  creatingOrder.value = true
  try {
    const order = await createPointRechargeOrder(selectedPackage.value.id, 'alipay_qr')
    orderNo.value = order.orderNo
    payUrl.value = order.payUrl || ''
    if (!payUrl.value) {
      errorMsg.value = '未获取到支付宝二维码，请稍后重试'
      return
    }
    pollTimer = setTimeout(() => void pollOrderStatus(order.orderNo), 3000)
  } catch (err: unknown) {
    errorMsg.value = err instanceof Error ? err.message : '发起支付宝支付失败，请稍后重试'
  } finally {
    creatingOrder.value = false
  }
}

function handleClose() {
  resetOrderState()
  emit('close')
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      resetOrderState()
      void fetchPackages()
    } else {
      stopPolling()
    }
  },
  { immediate: true },
)

onUnmounted(stopPolling)
</script>

<style scoped lang="scss">
:global(.points-purchase-wrap .ant-modal-content) {
  background: #141414;
  border: 1px solid #2b2b2b;
  border-radius: 14px;
  padding: 20px 24px 24px;
}

:global(.points-purchase-wrap .ant-modal-header) {
  background: transparent;
  margin-bottom: 18px;
}

:global(.points-purchase-wrap .ant-modal-title) {
  color: #f3f3f3;
}

:global(.points-purchase-wrap .ant-modal-close) {
  color: #8c8c8c;
}

:global(.points-purchase-wrap .ant-modal-close:hover) {
  color: #e5e5e5;
  background: rgba(255, 255, 255, 0.06);
}

.points-purchase {
  &__title-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-right: 28px;
    font-size: 16px;
    font-weight: 600;
    color: #f3f3f3;
  }

  &__balance {
    font-size: 13px;
    font-weight: 400;
    color: #9e9e9e;

    strong {
      margin-left: 4px;
      font-size: 16px;
      font-weight: 600;
      color: #c8ad7f;
    }
  }

  &__loading {
    display: flex;
    justify-content: center;
    padding: 64px 0;
  }

  &__cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;

    @media (max-width: 640px) {
      grid-template-columns: 1fr;
    }
  }

  &__card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 22px 20px 18px;
    border-radius: 12px;
    border: 1px solid #2c2c2c;
    background: linear-gradient(180deg, #1f1f1f 0%, #191919 100%);
    text-align: left;
    cursor: pointer;
    transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;

    &:hover:not(&--active) {
      border-color: #4a4338;
      transform: translateY(-1px);
    }

    &--active {
      border-color: #b89c6f;
      box-shadow: 0 0 0 1px rgba(184, 156, 111, 0.28);
      background: linear-gradient(180deg, #24221e 0%, #1a1917 100%);
    }
  }

  &__card-header {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  &__card-name {
    font-size: 15px;
    font-weight: 500;
    color: #d4d4d4;
    line-height: 1.4;
  }

  &__card-discount {
    flex-shrink: 0;
    padding: 2px 8px;
    border-radius: 999px;
    background: linear-gradient(90deg, rgba(200, 173, 127, 0.24) 0%, rgba(179, 146, 94, 0.16) 100%);
    border: 1px solid rgba(200, 173, 127, 0.55);
    color: #e6cfa3;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.3;
  }

  &__card-price {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px;
    margin-top: 14px;
    color: #f5f5f5;
    font-variant-numeric: tabular-nums;
  }

  &__card-currency {
    font-size: 18px;
    font-weight: 500;
    color: #d9d9d9;
  }

  &__card-amount {
    font-size: 32px;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.02em;
  }

  &__card-original {
    margin-left: 6px;
    font-size: 13px;
    font-weight: 400;
    color: #787878;
    text-decoration: line-through;
  }

  &__card-points {
    margin-top: 12px;
    font-size: 14px;
    font-weight: 500;
    color: #c8ad7f;
  }

  &__card-divider {
    width: 100%;
    height: 1px;
    margin-top: 18px;
    background: rgba(255, 255, 255, 0.08);
  }

  &__checkout {
    display: grid;
    grid-template-columns: 1fr 240px;
    gap: 20px;
    margin-top: 20px;
    padding: 18px 20px;
    border-radius: 12px;
    border: 1px solid #262626;
    background: #1a1a1a;

    @media (max-width: 640px) {
      grid-template-columns: 1fr;
    }
  }

  &__summary {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  &__summary-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
  }

  &__summary-label {
    color: #8c8c8c;
  }

  &__summary-val {
    color: #e5e5e5;
    font-weight: 500;

    &--gold {
      color: #c8ad7f;
    }
  }

  &__channel-badge {
    padding: 2px 10px;
    border-radius: 999px;
    background: rgba(22, 119, 255, 0.16);
    border: 1px solid rgba(22, 119, 255, 0.4);
    color: #69b1ff;
    font-size: 12px;
    font-weight: 500;
  }

  &__summary-amount-wrap {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: flex-end;
    gap: 8px;
  }

  &__summary-discount {
    padding: 1px 7px;
    border-radius: 4px;
    background: rgba(200, 173, 127, 0.16);
    border: 1px solid rgba(200, 173, 127, 0.38);
    color: #e6cfa3;
    font-size: 11px;
    font-weight: 500;
  }

  &__summary-original {
    font-size: 13px;
    color: #787878;
    text-decoration: line-through;
    font-variant-numeric: tabular-nums;
  }

  &__summary-amount {
    font-size: 20px;
    font-weight: 700;
    color: #f5f5f5;
    font-variant-numeric: tabular-nums;
  }

  &__agree {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
    font-size: 12px;
    color: #9e9e9e;
    cursor: pointer;

    a {
      color: #c8ad7f;
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  &__pay-btn {
    margin-top: 4px;
    height: 42px !important;
    border-radius: 8px !important;
    background: linear-gradient(90deg, #c8ad7f 0%, #b3925e 100%) !important;
    border: none !important;
    color: #141414 !important;
    font-weight: 600 !important;

    &:disabled {
      opacity: 0.45;
    }
  }

  &__error {
    margin: 0;
    font-size: 12px;
    color: #ff7875;
  }

  &__tip {
    margin: 2px 0 0;
    font-size: 12px;
    line-height: 1.5;
    color: #737373;
  }

  &__qr-box {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__qr-stage {
    display: flex;
    width: 100%;
    min-height: 220px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 14px;
    border-radius: 10px;
    border: 1px dashed #333333;
    background: #141414;
    text-align: center;
  }

  &__qr-paper {
    padding: 6px;
    border-radius: 8px;
    background: #ffffff;
    line-height: 0;
  }

  &__qr-frame {
    display: block;
    width: 180px;
    height: 180px;
    border: 0;
    overflow: hidden;
  }

  &__qr-expired {
    display: flex;
    width: 180px;
    height: 180px;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    line-height: 1;
    color: #8c8c8c;
  }

  &__cashier-link {
    font-size: 12px;
    color: #c8ad7f;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  &__qr-status {
    margin: 0;
    font-size: 12px;
    color: #bfbfbf;

    &--expired {
      color: #ff7875;
    }
  }

  &__order-no {
    margin: 0;
    font-size: 11px;
    color: #737373;
    word-break: break-all;
  }

  &__qr-placeholder {
    font-size: 12px;
    line-height: 1.7;
    color: #737373;

    p {
      margin: 0;
    }
  }
}
</style>
