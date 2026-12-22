import type { LibraryAsset } from '@/components/AssetLibrary/api'
import http from '@/service/http'

const base = '/admin-api/ai/video-local-lab'
export type Layer = 'source' | 'repaired' | 'translated'
export interface VideoLimits {
  extension: string
  maxBytes: number
  maxSeconds: number
  maxLongEdge: number
  maxShortEdge: number
  maxBatch: number
}
export interface LanguageGroup {
  label: string
  options: { value: string; label: string }[]
}
export interface LabTask {
  state: 'QUEUED' | 'RUNNING' | 'PAYMENT_PENDING' | 'FAILED' | 'REVIEW_REQUIRED' | 'SUCCESS' | 'NO_TEXT'
  stage?: string
  playbackUrl?: string
  playbackExpiresAt?: number
  hasPreview?: boolean
  canDiagnose?: boolean
  canContinueOverlay?: boolean
  duration?: number
  error?: string
}

export const config = () => http.get<{ pointsPerSecond: number; sourceLanguages?: { value: string; label: string }[]; limits?: VideoLimits; autoCompose?: boolean; subtitleMode?: 'unconfigured' | 'overlay'; languageGroups?: LanguageGroup[]; enabled: boolean; ready: boolean; eraseProvider?: string; textTranslation?: string; seedXConfigured?: boolean; volcengineOcr?: boolean; cloudUpload?: boolean }>(base + '/config')
export function playbackUrl(job: LabTask) {
  return job.playbackExpiresAt && job.playbackExpiresAt > Date.now() + 30000 ? job.playbackUrl : undefined
}
export interface Job extends LabTask { id: string; target: string }
export interface Item { batch: string; slot: number; name: string; source: string; job: Job }
export const getTasks = (ids?: string[]) =>
  http.get<Item[]>(base + '/tasks', ids ? { ids: ids.join(',') } : undefined)
export function createTask(source: File | LibraryAsset, sourceLanguage: string, targets: string[], batch: string, slot: number) {
  const form = new FormData()
  if ('source' in source) {
    form.append('assetId', String(source.id))
    form.append('assetSource', source.source)
  } else {
    form.append('file', source)
  }
  form.append('sourceLanguage', sourceLanguage)
  form.append('targets', targets.join(','))
  form.append('batchId', batch)
  form.append('slot', String(slot))
  form.append('name', source.name || '视频')
  form.append('eraseProvider', 'volcengine-cloud-v1')
  return http.upload<Job[]>(base + '/batch', form)
}
export const getPreview = (id: string, layer: Layer) =>
  http.getBlob(base + '/tasks/' + id + '/preview', { layer })

export const diagnoseTask = (id: string) => http.get<{ detail: string }>(base + '/tasks/' + id + '/diagnosis')
export const getCover = (id: string) => http.getBlob(base + '/tasks/' + id + '/preview', { cover: true })
export const removeTask = (id: string) => http.delete<boolean>(base + '/tasks/' + id)
export const resumeTask = (id: string) => http.post<boolean>(base + '/tasks/' + id + '/resume')
