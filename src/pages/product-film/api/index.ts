import http from '@/service/http'
import type { StudioWork } from '@/service/api/studio'
import type { CommonAiModelItem } from '@/service/api/ai-model'
import type { PageResult } from '@/types/api'
export interface FilmTaskIdentity {
  taskId: string
  taskType: 'AUTO' | 'VIDEO'
}
export interface FilmTask extends Omit<StudioWork, 'id'>, FilmTaskIdentity {
  stage?: string
  videoTaskId?: string
  creationTitle?: string
  creationLabel?: string
  modelName?: string
  status: number
  errorMessage?: string
  videoUrl?: string
  previewUrl?: string
  prompt?: string
}
export interface FilmConfig {
  aiReady: boolean
  models: CommonAiModelItem[]
  markets: Record<string, string>
  languages: Record<string, string>
  videoTypes: Record<string, string>
}
export interface FilmRequest {
  facts?: string
  title: string
  script?: string
  imageUrls: string[]
  modelImageUrl?: string
  modelDescription?: string
  modelId: number
  ratio: string
  resolution: string
  duration: number
  submitKey: string
  videoType: string
  market: string
  language: string
}
export interface PlannedScript {
  videoType: string
  label: string
  script: string
}
export interface PlanRequest {
  imageUrls: string[]
  modelImageUrl?: string
  modelDescription?: string
  facts: string
  duration: number
  market: string
  language: string
  videoTypes: string[]
}
const base = '/admin-api/ai/product-film'
export const getConfig = () => http.get<FilmConfig>(`${base}/config`)
export const planFilm = (body: PlanRequest) =>
  http.post<PlannedScript[]>(`${base}/plan`, body, { timeoutMs: 300000 })
export const createFilm = (body: FilmRequest) => http.post<FilmTaskIdentity>(`${base}/auto-generate`, body, { timeoutMs: 30000 })
export const listFilms = (pageNo: number) => http.get<PageResult<FilmTask>>(`${base}/tasks`, { pageNo })
export const taskKey = (task: FilmTaskIdentity) => `${task.taskType}:${task.taskId}`
export const deleteFilm = (task: FilmTask) => {
  if (task.videoTaskId)
    return http.delete<boolean>('/admin-api/ai/video/delete-my', { id: task.videoTaskId })
  if (task.taskType === 'AUTO')
    return http.delete<boolean>(`${base}/tasks/${encodeURIComponent(task.taskId)}`)
  return Promise.reject(new Error('缺少视频任务编号，无法删除'))
}
export const saveFilm = (videoTaskId: string) => http.post<boolean>(`/admin-api/ai/assets/save?taskId=${encodeURIComponent(videoTaskId)}`)
