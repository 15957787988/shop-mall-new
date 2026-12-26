/** 项目展示图片统一从腾讯云 COS 加载，本地原图保留用于维护。 */
const IMAGE_BASE_URL =
  'https://shortvideo-1308198648.cos.ap-guangzhou.myqcloud.com/frontend/images/d832a4eca23d'

export function imageAssetUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path
  return `${IMAGE_BASE_URL}/${path.replace(/^\/?images\//, '').replace(/^\//, '')}`
}

/** 仅用于列表缩略图，保留签名链接和已有处理参数。 */
export function cosThumbnail(url?: string | null): string {
  if (!url) return ''
  if (/\.(mp4|mov|m4v|webm|mp3|wav|m3u8)$/i.test(url)) return url
  if (!/^https?:\/\/[\w-]+\.cos\.[\w-]+\.myqcloud\.com\/[^?#]+$/i.test(url)) return url
  return url + '?imageView2/2/w/800/format/webp/q/80/ignore-error/1'
}

/** 兼容历史记录中的画幅与像素尺寸写法。 */
export function previewAspectRatio(ratio?: string | null): string {
  const match = ratio?.trim().match(/^([1-9]\d*)\s*[:/x×]\s*([1-9]\d*)$/i)
  return match ? `${match[1]} / ${match[2]}` : '1 / 1'
}
