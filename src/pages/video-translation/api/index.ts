import http from '@/service/http'
export interface TranslationRequest {
  submitKey: string
  videoUrl: string
  sourceLanguage: string
  targetLanguage: string
  mode: string
  keepBackground: boolean
  eraseSubtitle: boolean
  fontSize?: number
  recognition: string
}
export interface TranslationTask {
  id: string
  state: string
  videoUrl: string
  resultUrl?: string
  requiredPoints?: number
  availablePoints?: number
  error?: string
  seconds?: number
  createdAt: string
  settings: TranslationRequest
}
export interface TranslationConfig {
  ready: boolean
  message: string
  languages: Record<string, string>
  pointsPerSecond: number
  priceUnit: string
  pointsPerMinute: Record<string, number>
  erasePointsPerMinute: number
}
export const getConfig = () => http.get<TranslationConfig>('/admin-api/ai/video-translation/config')
export const getTasks = () => http.get<TranslationTask[]>('/admin-api/ai/video-translation/tasks')
export const createTask = (body: TranslationRequest) =>
  http.post<string>('/admin-api/ai/video-translation/tasks', body)

export const deleteTask = (id: string) => http.delete<boolean>(`/admin-api/ai/video-translation/tasks/${id}`)

export interface TranslationBalance {
  translationAvailablePoints: number
  restrictedAvailablePoints: number
  policyVersion: number
}
export const getTranslationBalance = () => http.get<TranslationBalance>('/admin-api/ai/points/balance')
