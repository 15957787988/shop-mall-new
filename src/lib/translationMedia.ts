// 工具、首页和对照指南共用公开素材与上传规则。
export const translationPath = '/video-translation/'
export const screenTextPath = '/video-local-lab/'
export const translationGuidePath = '/video-translation/guide/'

export const voiceLimits = { maxMB: 50, maxSeconds: 600 }
export const screenDefaults = {
  extension: '.mp4',
  maxBytes: 200 * 1024 ** 2,
  maxSeconds: 300,
  maxLongEdge: 1920,
  maxShortEdge: 1080,
  maxBatch: 5,
}
export const voiceUploadRule = `每次 1 个 MP4，小于 ${voiceLimits.maxMB} MB，时长不超过 ${
  voiceLimits.maxSeconds / 60
} 分钟`
export const screenUploadRule = `每批最多 ${screenDefaults.maxBatch} 个 MP4，每个不超过 ${
  screenDefaults.maxBytes / 1024 ** 2
} MB、${screenDefaults.maxSeconds / 60} 分钟，长边不超过 ${
  screenDefaults.maxLongEdge
} 像素，短边不超过 ${screenDefaults.maxShortEdge} 像素`

// 每条成片分别向上取整到千分之一积分，再按语言和文件累加。
export function estimateMilliPoints(seconds: number, pointsPerSecond: number) {
  return Math.ceil(seconds * pointsPerSecond * 1000 - 1e-9)
}

export const voiceExamples = [
  {
    code: 'ZH',
    name: '中文原片',
    url: 'https://shortvideo-1308198648.cos.ap-guangzhou.myqcloud.com/video-translation/source/1797000961398_565af475af9d47109d4221f8f4f6bf72.mp4',
  },
  {
    code: 'EN',
    name: '英文译制版',
    url: 'https://shortvideo-1308198648.cos.ap-guangzhou.myqcloud.com/video-translation/results/4cc9131ddf3a47c0939e97d292350583.mp4',
  },
]

export const voiceLanguages: Record<string, string> = {
  zh: '中文',
  en: '英语',
  ja: '日语',
  ko: '韩语',
  de: '德语',
  fr: '法语',
  ru: '俄语',
  es: '西班牙语',
  pt: '葡萄牙语',
  it: '意大利语',
  id: '印尼语',
  vi: '越南语',
  th: '泰语',
  ar: '阿拉伯语',
  tr: '土耳其语',
}

export const screenExamples = [
  {
    code: 'ZH',
    name: '中文原片',
    url: 'https://shortvideo-1308198648.cos.ap-guangzhou.myqcloud.com/uploads/1797603260316_146c32366a304ea9a9845ab7103af1e2.mp4',
  },
  {
    code: 'KO',
    name: '韩语字幕版',
    url: 'https://shortvideo-1308198648.cos.ap-guangzhou.myqcloud.com/uploads/1797756284622_d49bf56b243c4b18b950c979d6fbd742.mp4',
  },
]
