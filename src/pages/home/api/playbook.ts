import http from '@/service/http'

export interface PlaybookKeyword {
  category: string
  keyword: string
}

export interface PlaybookMaterialItem {
  id: number
  externalId: string
  groupId: string
  tags: string[]
  category1: string
  category2: string
  category3: string
  title: string
  coverUrl: string
  duration: string
  durationBucket: string
  hook: string
  format: string
  formula: string
  keywords: PlaybookKeyword[]
  templates: string[]
  sellingPointCount: number
  sourcePeriod: string
}

export interface PlaybookDetailPayload {
  video?: string
  matDesc?: string
  matClip?: string
  tj?: {
    ht?: string
    hy?: string
    cp?: string[]
    tp?: string
    tg?: [string, string][]
  }
  golden?: { what?: string; why?: string }
  variants?: { fit?: string; list?: string[] }
  sp?: Array<{
    point?: string
    pain?: string
    quotes?: string[]
    templates?: string[]
    visual?: string
  }>
  audience?: string[]
  adapt?: string[]
  recipe?: { must?: string; swap?: string; steps?: string }
  script?: { h?: string; e?: string; t?: string; c?: string; full?: string }
  entry?: string
  price?: string
  cta?: string
  kws?: Array<{ cat?: string; k?: string; ev?: string }>
}

export interface PlaybookMaterialDetail extends PlaybookMaterialItem {
  videoUrl?: string
  detail?: PlaybookDetailPayload
}

export interface PlaybookFilters {
  tags: string[]
  category1List: string[]
  category2List: string[]
  category3List: string[]
  durationBuckets: string[]
  hooks: string[]
}

export interface PlaybookPageResult {
  list: PlaybookMaterialItem[]
  total: number
}

export async function getPlaybookFilters(params?: {
  tag?: string
  category1?: string
  category2?: string
}): Promise<PlaybookFilters> {
  return http.get<PlaybookFilters>('/admin-api/playbook/filters', params)
}

export async function getPlaybookItems(params: {
  tag?: string
  category1?: string
  category2?: string
  category3?: string
  durationBucket?: string
  hook?: string
  keyword?: string
  pageNo?: number
  pageSize?: number
}): Promise<PlaybookPageResult> {
  return http.get<PlaybookPageResult>('/admin-api/playbook/items', params)
}

export async function getPlaybookDetail(id: number): Promise<PlaybookMaterialDetail> {
  return http.get<PlaybookMaterialDetail>(`/admin-api/playbook/items/${id}`)
}
