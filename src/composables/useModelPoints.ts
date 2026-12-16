import { computed, ref, watch } from 'vue'
import { useAuthStore } from '@/store/auth'
import http from '@/service/http'
import { estimateModelPoints, type ModelPricing, type EstimateOptions } from '@/lib/modelPricing'

type Model = { id?: number | string; modelId?: number | string; pricing?: ModelPricing | null }

export function modelQuote(model: Model | null | undefined, options: EstimateOptions) {
  const modelId = model?.modelId ?? model?.id
  if (!modelId || !model?.pricing || (options.count ?? 1) < 1) return null
  return { model, request: { modelId, count: 1, ...options } }
}

/** 登录后仅发送规格，由服务端模拟逐笔冻结。切换用户或规格时丢弃旧响应。 */
export function useModelPoints(source: () => ReturnType<typeof modelQuote>) {
  const auth = useAuthStore()
  const input = computed(source)
  const key = computed(() => {
    if (!auth.isLoggedIn || !input.value) return ''
    return JSON.stringify([auth.userInfo?.id, auth.availablePoint, input.value.request])
  })
  const response = ref<{ key: string; points: number }>()
  watch(key, (value, _, cleanup) => {
    response.value = undefined
    const request = input.value?.request
    if (!value || !request) return
    let active = true
    const timer = setTimeout(async () => {
      try {
        const data = await http.post<{ points: number }>('/admin-api/ai/points/quote', request)
        if (active && data?.points != null && Number.isFinite(Number(data.points))) response.value = { key: value, points: Number(data.points) }
      } catch {
        // 报价失败时不复用过期折扣。公共请求层负责提示错误。
      }
    }, 150)
    cleanup(() => { active = false; clearTimeout(timer) })
  }, { immediate: true })
  return computed(() => {
    const item = input.value
    if (!item) return null
    if (!auth.isLoggedIn) return estimateModelPoints(item.model, item.request)
    return response.value?.key === key.value ? response.value.points : null
  })
}
