import http from '@/service/http'
import { getAccessToken } from '@/lib/auth/storage'

const inFlight = new Map<string, Promise<unknown>>()
const unresolved = new Map<string, string>()

/** 仅保存待确认请求的摘要和随机编号，不保存用户凭证、图片或提示词。 */
async function requestSlot(signature: string) {
  // 非安全上下文没有 Web Crypto 摘要，原始数据只在内存中使用。
  if (!crypto.subtle) return null
  const data = new TextEncoder().encode(signature)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return 'generation:' + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

export function generationRequestId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
}

async function submit<T>(signature: string, url: string, body: object, header: boolean) {
  const token = getAccessToken()
  const storageKey = await requestSlot(signature)
  if (token !== getAccessToken()) throw new Error('登录状态已变化，请重新确认生成内容')
  const slot = storageKey ?? signature
  let key = unresolved.get(slot)
  try {
    if (storageKey) key ||= sessionStorage.getItem(storageKey) || undefined
  } catch { /* 浏览器禁用存储时，仍可在当前页面复用请求编号。 */ }
  key ||= generationRequestId()
  unresolved.set(slot, key)
  if (storageKey) {
    try {
      sessionStorage.setItem(storageKey, key)
      unresolved.delete(slot)
    } catch { /* 当前页面仍有内存回执。 */ }
  }

  // 断网、超时等异常保留编号，只有收到任务回执后才允许同参数发起新一轮生成。
  const result = header
    ? await http.post<T>(url, body, { headers: { 'Idempotency-Key': key } })
    : await http.post<T>(url, { ...body, idempotencyKey: key })
  unresolved.delete(slot)
  try {
    if (storageKey) sessionStorage.removeItem(storageKey)
  } catch { /* 浏览器存储不可用。 */ }
  return result
}

export async function submitGeneration<T>(url: string, input: object, header = false): Promise<T> {
  // 已有批次逐张分配的编号不能按内容合并，同一批可以有多张相同提示词的图片。
  if ((input as { idempotencyKey?: string }).idempotencyKey) return http.post<T>(url, input)
  const body: object = JSON.parse(JSON.stringify(input))
  // 在异步计算指纹前合并连点，防止第一份回执比第二次摘要计算更早到达。
  const signature = JSON.stringify([getAccessToken(), url, body])
  const pending = inFlight.get(signature)
  if (pending) return pending as Promise<T>
  const request = submit<T>(signature, url, body, header)
    .finally(() => inFlight.delete(signature))
  inFlight.set(signature, request)
  return request
}
