<template>
  <section class="point-balance" :class="{ compact }" aria-live="polite">
    <div class="point-balance__row">
      <strong>可用积分余额：{{ balance ? format(balance.availablePoints) + ' 点' : failed ? '暂不可用' : '…' }}</strong>
      <Button v-if="recharge" type="link" size="small" @click="recharge">充值</Button>
    </div>
    <template v-if="balance?.policyVersion === 2">
      <div>通用充值积分：{{ format(balance.translationAvailablePoints) }} 点</div>
      <div>免费积分：{{ format(balance.restrictedAvailablePoints) }} 点</div>
      <small v-if="!compact">免费积分仅限指定 AI 生成，视频翻译只扣通用充值积分。</small>
    </template>
    <template v-else-if="balance">
      <div>通用积分：{{ format(balance.availablePoints) }} 点</div>
      <div>免费积分：0 点</div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Button } from 'ant-design-vue'
import http from '@/service/http'

defineProps<{ compact?: boolean; recharge?: () => void }>()
const emit = defineEmits<{ policy: [version: number] }>()
interface Balance {
  availablePoints: number
  translationAvailablePoints: number
  restrictedAvailablePoints: number
  policyVersion: number
}
const balance = ref<Balance>()
const failed = ref(false)
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 4 }).format
onMounted(async () => {
  try {
    balance.value = await http.get<Balance>('/admin-api/ai/points/balance')
    emit('policy', balance.value.policyVersion)
  } catch {
    failed.value = true
  }
})
</script>

<style scoped>
.point-balance {
  padding: 12px 10px;
  border-bottom: 1px solid var(--color-border-whisper);
  color: var(--color-ink-secondary);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  line-height: 1.85;
  overflow-wrap: anywhere;
}
.point-balance__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--color-ink-primary);
  font-size: 14px;
  margin-bottom: 4px;
}
small {
  display: block;
  margin-top: 5px;
  line-height: 1.5;
  color: var(--color-ink-tertiary);
}
.compact {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0 14px;
  padding: 0;
  border: none;
  text-align: right;
}
.compact .point-balance__row {
  width: 100%;
  justify-content: flex-end;
  color: inherit;
  margin: 0;
}
</style>
