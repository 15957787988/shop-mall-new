import http from '@/service/http'

/** 画布统一文件上传 — 走 /admin-api/infra/file/upload */
export async function uploadCanvasFile(file) {
  if (file.size > 500 * 1024 * 1024) throw new Error('单个文件不能超过 500MB')
  const formData = new FormData()
  formData.append('file', file)
  const projectId = new URLSearchParams(window.location.search).get('projectId')
  if (projectId) formData.append('projectId', projectId)
  const url = await http.upload('/admin-api/infra/file/upload', formData)
  if (!url || typeof url !== 'string') throw new Error('上传失败：服务器未返回文件地址，请重试')
  return url
}
