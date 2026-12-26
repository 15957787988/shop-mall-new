import { withUploadSlot } from '@/service/uploadQueue'
import axios, { type AxiosRequestConfig } from 'axios'
import NProgress from 'nprogress'
import { ApiError, type CommonResult } from '@/types/api'
import { getAccessToken } from '@/lib/auth/storage'
import { isPageRead } from '@/service/pageReads'
import { apiEnv } from '@/service/env'
import { businessResponseError, reportRequestError, responseErrorMessage } from '@/service/requestError'

axios.defaults.baseURL = apiEnv.baseUrl
axios.defaults.timeout = 120000
axios.defaults.headers.post['Content-Type'] = 'application/json;charset=UTF-8'

export interface HttpRequestOptions {
  /** 单次请求超时；多阶段AI规划可显式延长。 */
  timeoutMs?: number
  /** 跳过鉴权头（登录等匿名接口） */
  skipAuth?: boolean
  /** 覆盖默认 Authorization */
  authorization?: string
  headers?: Record<string, string>
}

let onUnauthorized: (() => void) | null = null
let onPointsChanged: (() => void) | null = null

export function setOnPointsChanged(cb: (() => void) | null) {
  onPointsChanged = cb
}

export function setOnUnauthorized(cb: (() => void) | null) {
  onUnauthorized = cb
}

function resolveUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${apiEnv.baseUrl}${normalized}`
}

export { resolveUrl as resolveApiUrl }

export function buildApiHeaders(
  init?: Record<string, string>,
  options?: { skipAuth?: boolean },
): Record<string, string> {
  const headers: Record<string, string> = { ...init }
  if (!headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  if (!options?.skipAuth) {
    const token = getAccessToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }
  return headers
}

function unwrapResponse<T>(json: CommonResult<T>, skipAuth?: boolean): T {
  if (!skipAuth && json.code === 401) {
    onUnauthorized?.()
    throw reportRequestError(new ApiError(responseErrorMessage(json) || '登录已过期，请重新登录', 401, json))
  }
  if (json.code !== 0) {
    throw reportRequestError(new ApiError(responseErrorMessage(json) || '请求失败，请稍后重试', json.code, json))
  }
  return json.data
}

function assertNotMock() {
  if (apiEnv.useMock) {
    throw reportRequestError(new ApiError('VITE_USE_MOCK=true，未走真实接口', -1))
  }
}

const publicToolPaths = ['/admin-api/ai/model/common/list', '/admin-api/ai/image/remix/config',
  '/admin-api/ai/image/retouch/config', '/admin-api/ai/image/fashion/config']

type ReadConfig = AxiosRequestConfig & { retryRead?: boolean }

async function retryRead(config: ReadConfig) {
  await new Promise(resolve => setTimeout(resolve, 350))
  if (config.signal?.aborted) throw new axios.Cancel('请求已取消')
  const auth = config.headers?.Authorization
  if (auth && auth !== `Bearer ${getAccessToken()}`) throw new axios.Cancel('登录状态已变化')
  return axios.request({ ...config, retryRead: false } as ReadConfig)
}

function mergeAxiosConfig(
  options?: HttpRequestOptions,
  extra?: AxiosRequestConfig,
): AxiosRequestConfig {
  const headers = buildApiHeaders(options?.headers, {
    skipAuth: options?.skipAuth,
  })
  if (options?.authorization && !options.skipAuth) {
    const auth = options.authorization.startsWith('Bearer ')
      ? options.authorization
      : `Bearer ${options.authorization}`
    headers.Authorization = auth
  }
  return {
    timeout: options?.timeoutMs ?? axios.defaults.timeout,
    ...extra,
    headers: {
      ...headers,
      ...extra?.headers,
    },
  }
}

axios.interceptors.request.use(
  (config) => {
    // 画布和工作室共用 Axios。重试时保留 false，防止再次进入重试。
    const read = config as ReadConfig
    if (read.method === 'get' && read.retryRead === undefined && !read.responseType &&
        isPageRead(read.url || '') && !read.params?.sync) {
      read.retryRead = true
      if (read.timeout === axios.defaults.timeout) read.timeout = 15000
    }
    const path = (config.url || '').split('?')[0].replace(/^https?:\/\/[^/]+/, '')
    const publicRead = config.method === 'get' && (publicToolPaths.includes(path) ||
      /^\/admin-api\/canvas\/templates(?:\/(?:categories|[0-9]+))?$/.test(path))
    if (publicRead && config.headers) delete config.headers.Authorization
    const publicRequest = publicRead || /^\/admin-api\/system\/auth\//.test(path) ||
      (config.method === 'get' && (/^\/admin-api\/pay\/point-packages$/.test(path) ||
        /^\/admin-api\/playbook\//.test(path)))
    if (!publicRequest && !getAccessToken() && !config.headers?.Authorization && path.includes('/admin-api/')) {
      return Promise.reject(new ApiError('请先登录', 401))
    }
    return config
  },
  (error) => {
   // NProgress.done()
    return Promise.reject(error)
  },
)

axios.interceptors.response.use(
  async (res) => {
  //  NProgress.done()
    let body: unknown = res.data
    if (body instanceof Blob && body.type.includes('json')) {
      try {
        body = JSON.parse(await body.text())
      } catch {
        throw reportRequestError(new ApiError('服务器响应格式错误，请稍后重试', 502))
      }
    }
    const error = businessResponseError(body)
    if (error) {
      if (res.config.method === 'get' && (res.config as ReadConfig).retryRead &&
          error.code === 500 && /database error:.*(?:timed out|timeout)/i.test(error.message)) {
        return retryRead(res.config)
      }
      if (error.code === 401 && res.config.headers?.Authorization) onUnauthorized?.()
      throw reportRequestError(error)
    }
    const path = (res.config.url || '').split('?')[0]
    // 仅提交生成后同步余额，历史与状态查询不能再次触发余额查询。
    const submission = res.config.method?.toLowerCase() === 'post' && (
      /\/ai\/(?:image|video)\/(?:common\/(?:generations|generate)|collections|planned-collections)$/.test(path)
      || /\/ai\/video\/replicate\/(?:tasks|prompt)$/.test(path)
      || /\/ai\/shop\/image-group\/(?:generate|regenerate)$/.test(path)
      || /\/ai\/product-film\/generate$/.test(path)
    )
    if (submission && res.data?.code === 0) onPointsChanged?.()
    return res
  },
  (error) => {
  //  NProgress.done()
    const config = error?.config as ReadConfig | undefined
    if (config?.method === 'get' && config.retryRead && !axios.isCancel(error) &&
        ([408, 502, 503, 504].includes(error.response?.status) ||
          (!error.response && (['ECONNABORTED', 'ETIMEDOUT', 'ERR_NETWORK'].includes(error.code) ||
            error.message === 'Network Error')))) {
      return retryRead(config)
    }
    if (error?.response?.status === 401 && error.config?.headers?.Authorization) onUnauthorized?.()
    return Promise.reject(reportRequestError(error))
  },
)

interface Http {
  get<T>(url: string, params?: unknown, options?: HttpRequestOptions): Promise<T>
  post<T>(url: string, params?: unknown, options?: HttpRequestOptions): Promise<T>
  put<T>(url: string, params?: unknown, options?: HttpRequestOptions): Promise<T>
  delete<T>(url: string, params?: unknown, options?: HttpRequestOptions): Promise<T>
  upload<T>(url: string, formData: FormData, options?: HttpRequestOptions): Promise<T>
  getBlob(
    url: string,
    params?: unknown,
    options?: HttpRequestOptions,
  ): Promise<Blob>
  fetchStream(
    url: string,
    body: unknown,
    options?: HttpRequestOptions,
  ): Promise<Response>
}

const http: Http = {
  get<T>(url: string, params?: unknown, options?: HttpRequestOptions) {
    assertNotMock()
    return axios
      .get<CommonResult<T>>(url, mergeAxiosConfig(options, { params }))
      .then((res) => unwrapResponse(res.data, options?.skipAuth))
  },

  post<T>(url: string, params?: unknown, options?: HttpRequestOptions) {
    assertNotMock()
    return axios
      .post<CommonResult<T>>(url, params, mergeAxiosConfig(options))
      .then((res) => unwrapResponse(res.data, options?.skipAuth))
  },

  put<T>(url: string, params?: unknown, options?: HttpRequestOptions) {
    assertNotMock()
    return axios
      .put<CommonResult<T>>(url, params, mergeAxiosConfig(options))
      .then((res) => unwrapResponse(res.data, options?.skipAuth))
  },

  delete<T>(url: string, params?: unknown, options?: HttpRequestOptions) {
    assertNotMock()
    return axios
      .delete<CommonResult<T>>(url, mergeAxiosConfig(options, { params }))
      .then((res) => unwrapResponse(res.data, options?.skipAuth))
  },

  upload<T>(url: string, formData: FormData, options?: HttpRequestOptions) {
    assertNotMock()
    return withUploadSlot(() => {
      const headers = buildApiHeaders({}, { skipAuth: options?.skipAuth })
      delete headers['Content-Type']
      return axios
        .post<CommonResult<T>>(url, formData, {
          timeout: options?.timeoutMs ?? 1800000,
          headers: {
            ...headers,
            ...options?.headers,
          },
        })
        .then((res) => unwrapResponse(res.data, options?.skipAuth))
    })
  },

  getBlob(url, params, options) {
    assertNotMock()
    return axios
      .get(url, {
        ...mergeAxiosConfig(options, { params }),
        responseType: 'blob',
      })
      .then((res) => res.data as Blob)
  },

  async fetchStream(url, body, options) {
    assertNotMock()
    if (!options?.skipAuth && !getAccessToken()) throw new ApiError('请先登录', 401)
    try {
      const response = await fetch(resolveUrl(url), {
        method: 'POST',
        headers: buildApiHeaders(options?.headers, { skipAuth: options?.skipAuth }),
        body: JSON.stringify(body),
      })
      const json: unknown = !response.ok || response.headers.get('content-type')?.includes('json')
        ? await response.clone().json().catch(() => null) : null
      const businessError = businessResponseError(json)
      if (!options?.skipAuth && (response.status === 401 || businessError?.code === 401)) onUnauthorized?.()
      if (!response.ok) {
        throw new ApiError(responseErrorMessage(json)
          || (response.status === 401 ? '登录已过期，请重新登录' : `请求失败（HTTP ${response.status}），请稍后重试`), response.status, json)
      }
      if (businessError) throw businessError
      return response
    } catch (error) {
      throw reportRequestError(error)
    }
  },
}

export default http
