<template>
  <ConfigProvider :theme="purchaseTheme">
  <Modal
    :open="open"
    :footer="null"
    :width="780"
    centered
    wrap-class-name="points-purchase-wrap"
    destroy-on-close
    @cancel="handleClose"
  >
    <template #title>
      <div class="points-purchase__title-bar">
        <span>购买积分</span>
        <PointBalance v-if="open" @policy="setPolicy" compact class="points-purchase__balance" />
      </div>
    </template>

    <div class="points-purchase">
      <div v-if="loadingPackages" class="points-purchase__loading">
        <Spin />
      </div>

      <div v-else-if="!packages.length && !allowCustom" class="points-purchase__loading">暂无可购买套餐，请稍后重试</div>
      <template v-else>
        <div v-if="packages.length" class="points-purchase__cards">
          <button
            v-for="pkg in packages"
            :key="pkg.id"
            type="button"
            class="points-purchase__card"
            :class="{ 'points-purchase__card--active': pkg.id === selectedId }"
            :aria-pressed="pkg.id === selectedId"
            @click="selectPackage(pkg.id)"
          >
            <div class="points-purchase__card-header">
              <div class="points-purchase__card-name">{{ formatPoints(pkg.points) }} 积分</div>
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
            <div v-if="pkg.bonusPoints" class="points-purchase__card-points">含赠送 {{ formatPoints(pkg.bonusPoints) }} 免费积分</div>
            <small v-if="pkg.policyVersion === 2 && Number(pkg.apimartQuotaPoints) > pkg.points">APIMart 可抵 {{ formatPoints(pkg.apimartQuotaPoints) }} 积分</small>
          </button>
        </div>

        <div v-if="allowCustom" class="custom-recharge">
          <label for="custom-payment">自定义充值</label>
          <div class="custom-recharge__field">
            <span>¥</span>
            <input id="custom-payment" v-model="customAmount" inputmode="decimal" placeholder="0.00"
              aria-label="自定义充值金额（元）" @focus="selectZeroAmount" @input="selectCustom"
              @blur="formatCustomAmount" />
          </div>
          <div class="custom-recharge__preview">
            预计到账 <strong>{{ formatPrice(customFen / 100) }}</strong> 通用积分
          </div>
          <p v-if="customAmount && !validAmount" class="points-purchase__error">请输入不超过 100,000 元的金额，最多两位小数</p>
          <p v-else class="custom-recharge__hint">1 元 = 1 通用积分，自定义充值不赠送免费积分</p>
        </div>
        <!-- 支付宝扫码支付区 -->
        <div v-if="selectedPackage" class="points-purchase__checkout">
          <div class="points-purchase__summary">
            <div class="points-purchase__summary-row">
              <span class="points-purchase__summary-label">{{ rechargeMode === 'custom' ? '充值方式' : '已选套餐' }}</span>
              <span class="points-purchase__summary-val">{{ rechargeMode === 'custom' ? '自定义充值' : formatPoints(selectedPackage.points) + ' 积分包' }}</span>
            </div>
            <div class="points-purchase__summary-row">
              <span class="points-purchase__summary-label">到账积分</span>
              <span class="points-purchase__summary-val points-purchase__summary-val--gold">
                +{{ formatPoints(selectedPackage.points) }} 积分
              </span>
            </div>
            <div v-if="selectedPackage.policyVersion === 2" class="points-purchase__breakdown">
              <div><span>通用积分</span><span>{{ formatPoints(selectedPackage.points - (selectedPackage.bonusPoints ?? 0)) }}</span></div>
              <div><span>免费积分</span><span>{{ formatPoints(selectedPackage.bonusPoints ?? 0) }}</span></div>
            </div>
            <p v-if="selectedPackage.bonusPoints">免费积分仅限指定 AI 生成，视频翻译只扣通用积分。</p>
            <p v-if="selectedPackage.policyVersion === 2 && Number(selectedPackage.apimartQuotaPoints) > selectedPackage.points">
              全部用于 APIMart 生成时可抵原价 {{ formatPoints(selectedPackage.apimartQuotaPoints) }} 积分。视频翻译按本金原价扣费。
            </p>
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
              :disabled="!agreed || selectedPackage.priceFen < 1"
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
                <p>确认充值金额后</p>
                <p>点击左侧按钮生成支付宝二维码</p>
              </div>
            </div>
          </div>
        </div>

      </template>
    </div>
  </Modal>

  </ConfigProvider>
</template>

<script setup lang="ts">
import PointBalance from './PointBalance.vue'
import { ref, computed, watch, onUnmounted } from 'vue'
import { ConfigProvider, theme, Modal, Spin, Button, Checkbox, message } from 'ant-design-vue'
import {
  getPointPackages,
  createPointRechargeOrder,
  getPointRechargeOrder,
  type PointRechargePackage,
} from '@/pages/pricing/api/pointRecharge'

const props = defineProps<{
  open: boolean
  points: number
}>()

const emit = defineEmits<{
  close: []
  paid: []
}>()

const purchaseTheme = { algorithm: theme.darkAlgorithm }
const rechargeMode = ref<'package' | 'custom'>('package')
const loadingPackages = ref(false)
const packages = ref<PointRechargePackage[]>([])
const selectedId = ref<number>(0)
const agreed = ref(true)
const creatingOrder = ref(false)
const payUrl = ref('')
const orderNo = ref('')
const orderExpired = ref(false)
const errorMsg = ref('')

let orderVersion = 0
let pollTimer: ReturnType<typeof setTimeout> | null = null

const allowCustom = ref(false)

const customAmount = ref('0.00')
const validAmount = computed(() => /^\d+(\.\d{0,2})?$/.test(customAmount.value) && Number(customAmount.value) <= 100000)
const customFen = computed(() => validAmount.value ? Math.round(Number(customAmount.value) * 100) : 0)

function setPolicy(version: number) {
  allowCustom.value = version === 2
  if (!allowCustom.value) {
    rechargeMode.value = 'package'
    selectedId.value = packages.value[0]?.id ?? 0
  }
}

function selectZeroAmount(event: FocusEvent) {
  if (Number(customAmount.value) === 0 && event.target instanceof HTMLInputElement) event.target.select()
}

function formatCustomAmount() {
  if (!customAmount.value || validAmount.value) customAmount.value = formatPrice(customFen.value / 100)
}

function selectCustom() {
  rechargeMode.value = 'custom'
  selectedId.value = 0
  resetOrderState()
}

const selectedPackage = computed<PointRechargePackage | null>(() => {
  if (rechargeMode.value === 'package') return packages.value.find(item => item.id === selectedId.value) ?? null
  const priceFen = customFen.value
  if (!allowCustom.value || !Number.isSafeInteger(priceFen) || priceFen < 0 || priceFen > 10000000) return null
  return { id: 0, code: 'custom', name: '自定义充值', priceFen, priceYuan: priceFen / 100,
    points: priceFen / 100, apimartQuotaPoints: priceFen / 100, policyVersion: 2, bonusPoints: 0 }
})

function formatPrice(yuan: number): string {
  return Number(yuan || 0).toFixed(2)
}

function formatPoints(val: number): string {
  return Number(val || 0).toLocaleString('en-US', { maximumFractionDigits: 4 })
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
  orderVersion++
  creatingOrder.value = false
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
    packages.value = list ?? []
  } catch {
    packages.value = []
  } finally {
    selectedId.value = rechargeMode.value === 'custom' ? 0 : packages.value[0]?.id ?? 0
    loadingPackages.value = false
  }
}

function selectPackage(id: number) {
  if (selectedId.value === id) return
  rechargeMode.value = 'package'
  customAmount.value = '0.00'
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
      message.success({ class: 'points-purchase-notice', content: `支付成功，已到账 ${formatPoints(order.points)} 积分` })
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
  if (!selectedPackage.value || selectedPackage.value.priceFen < 1 || !agreed.value || creatingOrder.value) return
  resetOrderState()
  creatingOrder.value = true
  const current = orderVersion
  const requested = selectedPackage.value
  try {
    const order = await createPointRechargeOrder(requested.id, 'alipay_qr', requested.id === 0 ? requested.priceFen : undefined)
    if (current !== orderVersion) return
    const pkg = selectedPackage.value
    if (!props.open || !pkg || order.packageId !== pkg.id) return
    if ((order.bonusPoints ?? 0) !== (pkg.bonusPoints ?? 0) || order.amountFen !== pkg.priceFen || order.points !== pkg.points ||
        order.policyVersion !== pkg.policyVersion || order.apimartQuotaPoints !== pkg.apimartQuotaPoints) {
      await fetchPackages()
      message.warning({ class: 'points-purchase-notice', content: '套餐已经更新，请重新确认后支付' })
      return
    }
    orderNo.value = order.orderNo
    payUrl.value = order.payUrl || ''
    if (!payUrl.value) {
      errorMsg.value = '未获取到支付宝二维码，请稍后重试'
      return
    }
    pollTimer = setTimeout(() => void pollOrderStatus(order.orderNo), 3000)
  } catch (err: unknown) {
    if (current === orderVersion) errorMsg.value = err instanceof Error ? err.message : '发起支付宝支付失败，请稍后重试'
  } finally {
    if (current === orderVersion) creatingOrder.value = false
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
      rechargeMode.value = 'custom'
      customAmount.value = '0.00'
      resetOrderState()
      void fetchPackages()
    } else {
      customAmount.value = '0.00'
      allowCustom.value = false
      stopPolling()
    }
  },
  { immediate: true },
)

onUnmounted(stopPolling)
</script>

<style scoped lang="scss">
:global(.points-purchase-notice .ant-message-notice-content) {
  background: var(--color-purchase-input);
}
:global(.points-purchase-notice .ant-message-custom-content > span:not(.anticon)) {
  color: var(--color-on-media);
  font-weight: 500;
}

.custom-recharge {
  display: grid;
  grid-template-columns: auto minmax(140px, 1fr) auto;
  align-items: center;
  gap: 6px 16px;
  margin-top: 14px;
  color: var(--color-purchase-text);
  &__field {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 12px;
    background: var(--color-purchase-input);
    border: 1px solid var(--color-purchase-border);
    border-radius: 10px;
    &:focus-within { border-color: var(--color-purchase-gold); }
    input {
      width: 100%;
      min-width: 0;
      height: 40px;
      border: 0;
      outline: none;
      background: transparent;
      color: var(--color-on-media);
      -webkit-text-fill-color: currentColor;
      font-size: 20px;
      font-variant-numeric: tabular-nums;
    }
  }
  p { grid-column: 2 / -1; margin: 0; font-size: 12px; }
  &__hint, &__preview { color: var(--color-purchase-muted); }
  strong { margin: 0 4px; font-size: 18px; color: var(--color-purchase-gold); }
  @media (max-width: 640px) {
    grid-template-columns: 1fr;
    p { grid-column: 1; }
  }
}
.points-purchase__card small { display: block; margin-top: 8px; color: var(--color-purchase-muted); line-height: 1.6; }
.points-purchase__summary > p { margin: 0; color: var(--color-purchase-muted); font-size: 12px; line-height: 1.6; }
.points-purchase__breakdown {
  display: grid; gap: 8px; padding: 12px 0; border-top: 1px solid var(--color-purchase-border);
  color: var(--color-purchase-muted); font-size: 13px;
  > div { display: flex; justify-content: space-between; }
}
:global(.points-purchase-wrap .ant-modal) {
  max-width: calc(100vw - 32px);
  padding-bottom: 0;
}
:global(.points-purchase-wrap .ant-modal-content) {
  display: flex;
  flex-direction: column;
  max-height: min(760px, calc(100dvh - 48px));
  overflow: hidden;
  background: #141414;
  border: 1px solid #2b2b2b;
  border-radius: 14px;
  padding: 20px 24px 24px;
}

:global(.points-purchase-wrap .ant-modal-body) {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
:global(.points-purchase-wrap .ant-modal-header) {
  flex-shrink: 0;
  background: transparent;
  margin-bottom: 12px;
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
    flex-wrap: wrap;
    gap: 6px;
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
    padding: 14px 16px;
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
    margin-top: 10px;
    color: #f5f5f5;
    font-variant-numeric: tabular-nums;
  }

  &__card-currency {
    font-size: 18px;
    font-weight: 500;
    color: #d9d9d9;
  }

  &__card-amount {
    font-size: 22px;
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
    margin-top: 6px;
    font-size: 12px;
    font-weight: 500;
    color: #c8ad7f;
  }

  &__checkout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 200px;
    gap: 20px;
    margin-top: 14px;
    padding: 14px 16px;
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
    gap: 8px;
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
    height: 38px !important;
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
    min-height: 180px;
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
