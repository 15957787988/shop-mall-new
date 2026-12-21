<template>
  <Modal :open="open" title="积分明细" :footer="null" :width="1140" destroy-on-close @cancel="emit('close')">
    <div class="credit-tools">
      <Select v-model:value="type" :options="typeOptions" aria-label="变动类型" @change="search" />
      <Select v-model:value="source" :options="sourceOptions" aria-label="积分来源" @change="search" />
      <Button :loading="loading" @click="fetchRecords">刷新</Button>
    </div>
    <Alert v-if="error" type="error" show-icon :message="error" />
    <Table :columns="columns" :scroll="{ x: 950, y: 480 }" :data-source="records" :loading="loading"
      :pagination="pagination" row-key="recordKey" size="middle" @change="onTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'feature'">
          <strong>{{ feature(record) }}</strong>
          <div class="credit-secondary">{{ record.model }}<template v-if="record.targetLanguage"> · {{ record.targetLanguage }}</template></div>
        </template>
        <template v-else-if="column.key === 'amount'">
          <span :class="{ 'credit-income': Number(record.amount) > 0 }">{{ change(record) }}</span>
        </template>
        <template v-else-if="column.key === 'source'">{{ sourceText(record) }}</template>
        <template v-else-if="column.key === 'state'">
          <Tag :color="record.state === 'SETTLED' || record.state === 'CREDITED' ? 'success' : 'default'">
            {{ stateLabels[record.state] || record.state }}
          </Tag>
          <span v-if="Number(record.refundedPoints) > 0" class="credit-secondary"> 已退款</span>
        </template>
        <template v-else-if="column.key === 'time'">{{ formatDateTime(record.createTime) }}</template>
        <template v-else-if="column.key === 'actions'"><Button type="link" @click="selected = record">详情</Button></template>
      </template>
    </Table>
    <Modal :open="!!selected" title="积分变动详情" :footer="null" @cancel="selected = null">
      <Descriptions v-if="selected" :column="1" bordered size="small">
        <DescriptionsItem label="使用功能">{{ feature(selected) }}</DescriptionsItem>
        <DescriptionsItem v-if="selected.targetLanguage" label="目标语言">{{ selected.targetLanguage }}</DescriptionsItem>
        <DescriptionsItem label="记录编号">{{ selected.businessKey || selected.recordKey }}</DescriptionsItem>
        <DescriptionsItem label="积分变动">{{ change(selected) }}</DescriptionsItem>
        <DescriptionsItem label="积分来源">{{ sourceText(selected) }}</DescriptionsItem>
        <template v-if="selected.recordType === 'CONSUMPTION'">
          <DescriptionsItem label="计费原始值">{{ text(selected.basePoints) }}</DescriptionsItem>
          <DescriptionsItem label="预冻结">{{ text(selected.reservedPoints) }}</DescriptionsItem>
          <DescriptionsItem label="退款前扣除">{{ text(selected.actualPoints) }}</DescriptionsItem>
          <DescriptionsItem label="累计退回">{{ text(selected.refundedPoints) }}</DescriptionsItem>
        </template>
        <DescriptionsItem label="时间">{{ formatDateTime(selected.createTime) }}</DescriptionsItem>
      </Descriptions>
    </Modal>
  </Modal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Alert, Button, Descriptions, DescriptionsItem, Modal, Select, Table, Tag } from 'ant-design-vue'
import type { TablePaginationConfig } from 'ant-design-vue'
import http from '@/service/http'
import { formatDateTime } from '@/lib/formatTime'
interface RecordItem {
  recordKey: string
  businessKey?: string
  recordType: string
  creationTool?: string
  kind?: string
  model?: string
  targetLanguage?: string
  state: string
  amount?: number | string
  generalAmount?: number | string
  freeAmount?: number | string
  basePoints?: number | string
  reservedPoints?: number | string
  actualPoints?: number | string
  refundedPoints?: number | string
  createTime?: number | string
}
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const type = ref('ALL')
const source = ref('ALL')
const loading = ref(false)
const error = ref('')
const records = ref<RecordItem[]>([])
const selected = ref<RecordItem | null>(null)
const total = ref(0)
const pageNo = ref(1)
const pageSize = ref(10)
const typeOptions = [
  { label: '全部变动', value: 'ALL' }, { label: '消费', value: 'CONSUMPTION' },
  { label: '全部视频翻译', value: 'TRANSLATION' },
  { label: '画面文字翻译', value: 'TRANSLATION_LAB' },
  { label: '视频翻译（点播）', value: 'TRANSLATION_VOD' },
  { label: '充值', value: 'RECHARGE' }, { label: '含退款的消费', value: 'REFUND' },
  { label: '人工调整', value: 'ADJUSTMENT' },
]
const sourceOptions = [
  { label: '全部积分', value: 'ALL' }, { label: '通用积分', value: 'GENERAL' }, { label: '免费积分', value: 'FREE' },
]
const stateLabels: Record<string, string> = {
  CREDITED: '已到账', SETTLED: '已完成', RELEASE_PENDING: '退回中', RELEASED: '已解冻', RESERVED: '处理中',
  SUBMITTING: '处理中', SUBMITTED: '处理中', REVIEW: '待核对', SUCCEEDED: '待结算', INSUFFICIENT: '待补足',
}
const tools: Record<string, string> = {
  'product-set': '商品套图', 'detail-page': 'A+ 详情页', 'product-film': '带货视频',
  'image-remix': '图片复刻', 'video-remix': '视频复刻', 'product-retouch': '产品精修',
  'fashion-set': '服装组图', 'virtual-try-on': '模特穿戴', image: '图片创作', video: '视频创作',
}
function feature(row: RecordItem) {
  if (row.recordType === 'RECHARGE') return '积分充值'
  if (row.recordType === 'ADJUSTMENT') return Number(row.amount) < 0 ? '管理员扣减' : '管理员增加'
  if (row.businessKey?.startsWith('translation:lab:')) return '画面文字翻译'
  if (row.businessKey?.startsWith('translation:')) return '视频翻译（点播）'
  if (row.creationTool && tools[row.creationTool]) return tools[row.creationTool]
  if (row.businessKey?.startsWith('product-image:')) return '商品图片生成'
  return ({ image: '图片创作', video: '视频创作', audio: '音频创作' } as Record<string, string>)[row.kind || ''] || 'AI 任务'
}
function text(value?: string | number) {
  return value == null ? '—' : String(Number(Number(value).toFixed(4)))
}
function change(row: RecordItem) {
  if (row.state === 'RELEASED') return '0（已解冻）'
  if (row.amount == null) return '冻结 ' + text(row.reservedPoints)
  return (Number(row.amount) > 0 ? '+' : '') + text(row.amount)
}
function sourceText(row: RecordItem) {
  if (!['CREDITED', 'SETTLED'].includes(row.state)) return '—'
  if (row.generalAmount == null || row.freeAmount == null) return '历史未拆分'
  const parts = []
  if (Number(row.generalAmount)) parts.push('通用积分 ' + text(Math.abs(Number(row.generalAmount))))
  if (Number(row.freeAmount)) parts.push('免费积分 ' + text(Math.abs(Number(row.freeAmount))))
  return parts.join(' ＋ ') || '无净变动'
}
const columns = [
  { title: '时间', key: 'time', width: 180 }, { title: '使用功能', key: 'feature', width: 220 },
  { title: '积分变动', key: 'amount', width: 150 }, { title: '积分来源', key: 'source', width: 240 },
  { title: '状态', key: 'state', width: 130 }, { title: '操作', key: 'actions', width: 80 },
]
const pagination = computed(() => ({
  current: pageNo.value, pageSize: pageSize.value, total: total.value,
  position: ['bottomRight'],
  hideOnSinglePage: false,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showQuickJumper: true,
  showTotal: (count: number) => `共 ${count} 条`,
}))
let version = 0
async function fetchRecords() {
  const current = ++version
  loading.value = true
  error.value = ''
  try {
    const page = await http.get<{ list: RecordItem[]; total: number }>('/admin-api/ai/points/history', {
      pageNo: pageNo.value, pageSize: pageSize.value, type: type.value, source: source.value,
    })
    if (current !== version) return
    records.value = page.list || []
    total.value = page.total || 0
  } catch {
    if (current === version) { error.value = '积分明细加载失败，请点击刷新重试'; records.value = []; total.value = 0 }
  } finally {
    if (current === version) loading.value = false
  }
}
function search() { pageNo.value = 1; void fetchRecords() }
function onTableChange(value: TablePaginationConfig) {
  const size = value.pageSize || 10
  pageNo.value = size === pageSize.value ? value.current || 1 : 1
  pageSize.value = size
  void fetchRecords()
}
watch(() => props.open, (open) => {
  version++; selected.value = null; records.value = []
  if (open) { type.value = 'ALL'; source.value = 'ALL'; search() }
}, { immediate: true })
</script>

<style scoped lang="scss">
.credit-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
  :deep(.ant-select) { min-width: 150px; }
}
.credit-secondary { color: var(--color-ink-secondary); font-size: 12px; }
.credit-income { color: var(--color-success-mint); }
</style>
