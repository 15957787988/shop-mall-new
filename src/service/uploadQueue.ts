// 页面内所有上传入口共用名额，排队时间不计入请求超时。
const MAX_CONCURRENT_UPLOADS = 5
let activeUploads = 0
const waiting: Array<() => void> = []

export async function withUploadSlot<T>(upload: () => Promise<T>): Promise<T> {
  if (activeUploads < MAX_CONCURRENT_UPLOADS) {
    activeUploads += 1
  } else {
    await new Promise<void>((resolve) => waiting.push(resolve))
  }

  try {
    return await upload()
  } finally {
    const next = waiting.shift()
    if (next) next()
    else activeUploads -= 1
  }
}
