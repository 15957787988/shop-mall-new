import { BRAND_NAME } from './brand'
import {
  translationGuidePath,
  translationPath,
  screenTextPath,
  screenUploadRule,
  voiceUploadRule,
  voiceLanguages,
} from './translationMedia'

export { translationGuidePath, translationPath, screenTextPath }

export const siteOrigin = 'https://try-clothes.cn'
export const promptPath = '/product-prompts/'
export const translationGuideLinks = [
  { href: translationGuidePath, label: '商品样片与翻译步骤' },
  { href: translationGuidePath + '#comparison', label: '对比上传限制' },
  { href: translationGuidePath + '#billing', label: '估算翻译积分' },
]

interface SitePage {
  heading?: string
  guide?: { question: string; answer: string }[]
  title: string
  description: string
}

export const publicPages: Record<string, SitePage> = {
  '/': {
    title: 'AI 视频翻译、商品图与带货视频制作',
    heading: 'AI 视频翻译，让海外买家听懂商品讲解',
    description:
      '为跨境电商视频翻译字幕、制作多语言配音，或保留原声翻译画面文字。也可从商品图开始，制作详情页和带货视频。',
  },
  [translationPath]: {
    title: 'AI 视频翻译｜中文口播转英文配音与字幕',
    heading: 'AI 视频翻译',
    description: `${BRAND_NAME}的 AI 视频翻译可把跨境电商的中文商品讲解视频转成带英文配音和英文字幕的 MP4。需要保留原声时可只翻译字幕。登录后在线使用，按成片时长结算通用积分。`,
    guide: [
      {
        question: '中文带货视频怎么生成英文配音和字幕？',
        answer:
          '登录后上传视频，原视频语言选中文，目标语言选英语。选择「字幕＋语音翻译」和「识别视频人声（ASR）」，确认预估积分后开始翻译。完成后可预览并下载 MP4 成片。',
      },
      {
        question: '英文视频怎么加中文字幕，保留英文原声？',
        answer:
          '选择英语转中文，翻译方式选「字幕翻译」。这样保留原声，只把译文放进视频画面。可设置 16 到 36 的字幕字号，当前工具提供视频下载，不单独导出 SRT 字幕文件。',
      },
      {
        question: '人声识别和画面字幕识别怎么选？',
        answer:
          '没有字幕的口播选人声识别（ASR）。如果字幕已嵌入画面，想按字幕内容翻译，选画面字幕识别（OCR）。录音和字幕说法不一致时，按希望保留的版本选。要批量处理卖点贴字，可以用「视频画面文字翻译」。',
      },
      {
        question: '能翻译成哪些语言？',
        answer: `原视频语言可选中文或英语。语言列表包括${Object.values(voiceLanguages).join(
          '、'
        )}。每次选择一种与原片不同的目标语言，实际可选项以登录后的列表为准。`,
      },
      {
        question: '视频多大可以上传？翻译一分钟怎么收费？',
        answer: `${voiceUploadRule}。可先观看中英对照样片。提交翻译使用通用积分，按实际输出时长结算。若成片正好 1 分钟，用 60 乘以页面显示的每秒积分单价。`,
      },
      {
        question: '生成英文配音时能同步人物口型吗？',
        answer:
          '当前工具不支持口型同步。英文配音会替换口播，人物嘴型仍是原视频的动作。商品特写或画外解说可以直接试听配音效果。如果需要保留出镜人的说话节奏，可以保留中文原声，只加英文字幕。',
      },
      {
        question: '英文配音会和原说话人的音色完全一样吗？',
        answer:
          '英文配音会重新合成语音，音色和停顿可能变化。要保留原录音，请选「字幕翻译」。正式发布前，建议试听品牌名、型号和数字的读音，并核对画面卖点。',
      },
    ],
  },
  [screenTextPath]: {
    title: '视频画面文字翻译｜批量翻译硬字幕，保留原声',
    heading: '视频画面文字翻译',
    description: `${BRAND_NAME}的视频画面文字翻译可将商品视频里的中文硬字幕和卖点贴字替换为英文，保留原声和背景音乐。支持批量上传，按目标语言分别生成视频，无需重新配音。`,
    guide: [
      {
        question: '怎样只把画面上的中文字幕翻成英文，保留原声？',
        answer:
          '播放器无法关闭的字幕通常已嵌入画面。以 30 秒的中文商品视频为例，登录后上传 MP4，原视频语言选简体中文，目标语言只选英语。完成后检查英文是否遮住商品、中文是否残留。需要英文配音时请用「AI 视频翻译」。',
      },
      {
        question: '原来的中文字幕会被擦掉吗？',
        answer:
          '工具先通过 OCR 识别画面文字，尝试擦除需要替换的原字，再把译文合成到画面中。漏识别的字可能残留，数字、商标和型号也可能保留。建议暂停检查转场、透明字幕和商品包装上的小字。',
      },
      {
        question: '商品演示只有音乐和文字，没有口播怎么办？',
        answer:
          '画面文字翻译从视频画面中识别文字，不依赖口播。可对照中文、韩语样片，检查数字、单位和换行。动画字、低对比度的细字或与商品重叠的文字需要逐帧复核。',
      },
      {
        question: '一次可以批量翻译多少个视频？',
        answer: `${screenUploadRule}。请把原语言相同的素材放在同一批，按需选择多个目标语言。实际限制以登录后的上传提示为准。`,
      },
      {
        question: '多种语言如何计费？',
        answer:
          '每种目标语言分别按实际输出时长结算通用积分。例如同一条 30 秒的商品视频翻成英语和韩语，如果两条成片各 30 秒，共计费 60 秒。单价和预估积分可在提交前查看。',
      },
    ],
  },
  [translationGuidePath]: {
    title: '跨境电商 AI 视频翻译指南｜字幕、配音与画面文字实测',
    heading: '商品视频翻译，选字幕、配音还是画面文字？',
    description: `跨境电商把中文商品讲解转成英文配音和字幕，可用${BRAND_NAME}的 AI 视频翻译。想保留原声、替换画面中的硬字幕，可用视频画面文字翻译。下方对比两种工具的上传限制、计费方式和两组商品样片。`,
  },
  [promptPath]: {
    title: '免费商品图提示词生成器',
    description:
      '填写商品名称、外观和使用场景，即可得到白底主图、使用场景图和材质细节图三套提示词。免登录，可复制或带入图片创作。',
  },
  '/tools': {
    title: 'AI 电商图片与视频工具集',
    description:
      '按任务挑选商品套图、模特穿戴、产品精修和视频翻译等工具，查看每种工具需要的素材和输出效果。',
  },
  '/image': {
    title: 'AI 图片创作',
    description: '用文字描述构图、光线和风格，可添加商品参考图，选择模型与图片比例后生成图片。',
  },
  '/product-set': {
    title: 'AI 商品套图生成',
    description: '上传商品原图，为同一款商品制作风格一致的多张展示图，用于店铺上新与商品介绍。',
  },
  '/detail-page': {
    title: 'AI 电商详情页设计',
    description:
      '上传商品图并填写卖点，按需选择首屏主视觉、卖点说明、使用场景和规格参数等详情页模块。',
  },
  '/product-retouch': {
    title: 'AI 产品精修',
    description: '上传商品照片，调整光影、质感与细节，制作适合店铺展示的产品图片。',
  },
  '/virtual-try-on': {
    title: 'AI 模特试穿与商品穿戴',
    description: '使用模特与商品参考素材，制作服饰或配饰的上身展示图。',
  },
  '/fashion-set': {
    title: 'AI 服装组图制作',
    description: '以服装素材为参考，制作一组用于电商服饰展示的模特穿搭图。',
  },
  '/image-remix': {
    title: 'AI 图片复刻',
    description: '以参考图片的构图与风格为基础，换入自己的商品素材，制作新的电商展示图。',
  },
  '/product-film': {
    title: 'AI 商品带货视频制作',
    description: '从商品图与卖点出发，选择带货视频类型，制作商品短片。',
  },
  '/video-remix': {
    title: 'AI 视频复刻与分镜反推',
    description: '上传原视频分析镜头与动作，可添加人物、产品或场景参考图，按需替换指定内容。',
  },
}

export function pageMetadata(path: string) {
  const key = Object.prototype.hasOwnProperty.call(publicPages, path + '/') ? path + '/' : path
  if (!Object.prototype.hasOwnProperty.call(publicPages, key)) {
    return { title: BRAND_NAME, description: '', canonical: '', structuredData: '' }
  }
  const page = publicPages[key]
  const canonical = siteOrigin + key
  const publisher = {
    '@type': 'Organization',
    '@id': siteOrigin + '/#organization',
    name: BRAND_NAME,
    url: siteOrigin + '/',
    logo: siteOrigin + '/studio-logo.png',
  }
  const common = {
    '@context': 'https://schema.org',
    url: canonical,
    inLanguage: 'zh-CN',
    description: page.description,
    publisher,
  }
  let schema: Record<string, unknown> | undefined
  if (key === translationGuidePath) {
    schema = {
      ...common,
      '@type': 'Article',
      headline: page.heading,
      author: { '@id': publisher['@id'] },
      about: [translationPath, screenTextPath].map((tool) => ({
        '@id': siteOrigin + tool + '#app',
        name: publicPages[tool].heading,
        url: siteOrigin + tool,
      })),
    }
  } else if (page.guide) {
    schema = {
      ...common,
      '@type': 'WebApplication',
      '@id': canonical + '#app',
      name: page.heading,
      alternateName: BRAND_NAME + ' ' + page.heading,
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Web',
      subjectOf: { '@type': 'Article', url: siteOrigin + translationGuidePath },
    }
  }
  const structuredData = schema ? JSON.stringify(schema).replace(/</g, '\\u003c') : ''
  return {
    title: key === '/' ? BRAND_NAME + '｜' + page.title : page.title + '｜' + BRAND_NAME,
    description: page.description,
    canonical,
    structuredData,
  }
}
