<template>
  <Modal open title="充值记录" :width="940" :footer="null" @cancel="emit('close')">
    <div class="history-tools">
      <Select :value="status" aria-label="支付状态" :options="options" style="width: 128px" @change="changeStatus" />
      <Button :loading="loading" @click="load(1)">刷新</Button>
    </div>
    <Alert v-if="failed && !page" type="error" show-icon message="充值记录加载失败，请点击刷新重试" />
    <div v-else @scroll.capture="onScroll">
      <Table row-key="orderNo" :data-source="rows" :loading="loading && !page" :pagination="false"
        :scroll="{ x: 810, y: 420 }" size="middle" :locale="{ emptyText: '暂无符合条件的充值记录' }">
        <TableColumn title="充值订单" key="order" :width="258">
          <template #default="{ record }">
            <strong>{{ record.packageName }}</strong>
            <div class="order-id">{{ record.orderNo }}
              <Button type="text" size="small" title="复制订单号" aria-label="复制订单号" @click="copy(record.orderNo)">
                <CopyOutlined />
              </Button>
            </div>
          </template>
        </TableColumn>
        <TableColumn title="创建时间" key="time" :width="116">
          <template #default="{ record }">{{ record.createdAt?.replace('T', ' ').slice(0, 19) || '—' }}</template>
        </TableColumn>
        <TableColumn title="实付金额" key="amount" align="right">
          <template #default="{ record }">{{ record.status === 'PAID' ? '¥' + (record.amountFen / 100).toFixed(2) : '—' }}</template>
        </TableColumn>
        <TableColumn v-for="field in fields" :key="field.key" :title="field.title" align="right">
          <template #default="{ record }">{{ received(record, field.key) }}</template>
        </TableColumn>
        <TableColumn title="状态" key="status" align="center">
          <template #default="{ record }">
            <Tag :color="record.status === 'PAID' ? 'success' : 'error'">
              {{ label(record.status) }}
            </Tag>
          </template>
        </TableColumn>
      </Table>
    </div>
    <div v-if="page" class="history-pages" aria-live="polite">
      <Button v-if="failed" type="link" @click="load(page + 1)">加载失败，点击重试</Button>
      <span v-else-if="loading">正在加载…</span>
      <Button v-else-if="hasMore" type="link" @click="load(page + 1)">加载更多</Button>
      <span v-else-if="rows.length">已加载全部 {{ rows.length }} 条记录</span>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Alert, Button, Modal, Select, Table, TableColumn, Tag, message } from 'ant-design-vue'
import { CopyOutlined } from '@ant-design/icons-vue'
import { RECHARGE_PAGE_SIZE, getMyRechargeOrders, type PointRechargeOrder } from '@/pages/pricing/api/pointRecharge'

const emit = defineEmits<{ close: [] }>()
const labels = { PAID: '已到账', FAILED: '充值失败' }
const label = (value: keyof typeof labels) => labels[value] ?? '未知'
const options = [{ value: '', label: '全部状态' }, ...Object.entries(labels).map(([value, label]) => ({ value, label }))]
const fields = [{ key: 'principal', title: '通用积分' }, { key: 'bonus', title: '免费积分' }, { key: 'total', title: '合计到账' }]
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 4 })
function received(order: PointRechargeOrder, key: string) {
  if (order.status !== 'PAID') return '—'
  const bonus = order.bonusPoints ?? 0
  return format.format(key === 'bonus' ? bonus : key === 'principal' ? order.points - bonus : order.points)
}

const rows = ref<PointRechargeOrder[]>([])
const status = ref<keyof typeof labels | ''>('')
function changeStatus(value: typeof status.value) {
  status.value = value
  void load(1)
}
const page = ref(0)
const hasMore = ref(false)
const loading = ref(false)
const failed = ref(false)
let request = 0
async function load(next: number) {
  if (next > 1 && (loading.value || !hasMore.value)) return
  const current = ++request
  loading.value = true
  failed.value = false
  if (next === 1) {
    page.value = 0
    rows.value = []
    hasMore.value = false
  }
  try {
    const data = await getMyRechargeOrders(next, status.value || undefined)
    if (current !== request) return
    const visible = data.list.filter(row => status.value ? row.status === status.value : row.status === 'PAID' || row.status === 'FAILED')
    const orders = new Map(rows.value.map(row => [row.orderNo, row] as const))
    for (const row of visible) orders.set(row.orderNo, row)
    rows.value = Array.from(orders.values())
    page.value = next
    hasMore.value = data.list.length > 0 && next * RECHARGE_PAGE_SIZE < data.total
  } catch {
    if (current === request) failed.value = true
  } finally {
    if (current === request) loading.value = false
  }
}
function onScroll(event: Event) {
  const el = event.target
  if (!(el instanceof HTMLElement) || !el.classList.contains('ant-table-body')) return
  if (!failed.value && hasMore.value && el.scrollHeight - el.scrollTop - el.clientHeight <= 60) {
    void load(page.value + 1)
  }
}
async function copy(id: string) {
  try {
    await navigator.clipboard.writeText(id)
    message.success('订单号已复制')
  } catch {
    message.warning('复制失败，请手动选择订单号复制')
  }
}
onMounted(() => load(1))
</script>

<style scoped lang="scss">
.history-tools { display: flex; justify-content: space-between; margin: 20px 0 12px; }
.order-id { color: var(--color-ink-secondary); font-size: 12px; user-select: text; }
.history-pages { margin-top: 12px; text-align: center; color: var(--color-ink-secondary); font-size: 13px; }
</style>
