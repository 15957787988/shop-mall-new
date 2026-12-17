import axios from 'axios'
import { getAccessToken } from '@/lib/auth/storage'
import { ApiError } from '@/types/api'
import { showErrorToast } from '@/composables/useToast'

export function responseErrorMessage(body: unknown): string | undefined {
  if (!body || typeof body !== 'object') return undefined
  const result = body as Record<string, unknown>
  for (const value of [result.msg, result.message]) {
    if (typeof value === 'string' && value.trim()) return value
  }
}

/** 同时兼容 admin-api 的 msg 和旧接口的 message。 */
export function businessResponseError(body: unknown): ApiError | undefined {
  if (!body || typeof body !== 'object' || !('code' in body)) return undefined
  const result = body as Record<string, unknown>
  if (typeof result.code !== 'number' || result.code === 0) return undefined
  return new ApiError(responseErrorMessage(body)
    || (result.code === 401 ? '登录已过期，请重新登录' : '请求失败，请稍后重试'), result.code, body)
}

export function normalizeRequestError(error: unknown): Error {
  if (error instanceof ApiError) return error
  if (error && axios.isAxiosError(error)) {
    const status = error.response?.status
    let content = responseErrorMessage(error.response?.data)
    if (!content) {
      if (status === 401) content = '登录已过期，请重新登录'
      else if (status === 413) content = '请求内容过大，请减少内容或压缩文件后重试'
      else if (status === 504 || error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        content = '请求超时，请稍后重试'
      } else if (!error.response) content = '网络连接异常，请检查网络后重试'
      else content = `请求失败（HTTP ${status}），请稍后重试`
    }
    // 保留 response/code，避免破坏现有轮询、取消与重试判断。
    error.message = content
    return error
  }
  if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message)) {
    return new ApiError('网络连接异常，请检查网络后重试', -1)
  }
  if (error instanceof Error && error.message) return error
  return new ApiError('请求失败，请稍后重试', -1)
}

export function reportRequestError(error: unknown): unknown {
  if (axios.isCancel(error)
    || (error && typeof error === 'object' && (error as { name?: unknown }).name === 'AbortError')) return error
  const normalized = normalizeRequestError(error)
  if (!(normalized instanceof ApiError && normalized.code === 401 && !getAccessToken())) showErrorToast(normalized.message)
  return normalized
}
