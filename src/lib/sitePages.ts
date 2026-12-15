import { BRAND_NAME } from './brand'

export const siteOrigin = 'https://try-clothes.cn'
export const promptPath = '/product-prompts/'

interface SitePage {
  title: string
  description: string
}

export const publicPages: Record<string, SitePage> = {
  '/': {
    title: 'AI 商品图、详情页与带货视频制作',
    description:
      '用商品原图制作电商主图、详情页与带货视频。先免费编写商品图提示词，也可使用模特试穿、视频复刻和视频翻译工具。',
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
  '/video-translation': {
    title: 'AI 视频翻译与字幕配音',
    description: '查看中文原片与英文译制效果，上传视频，选择目标语言和字幕字号，翻译字幕与配音。',
  },
}

export function pageMetadata(path: string) {
  const key = path === '/product-prompts' ? promptPath : path
  if (!Object.prototype.hasOwnProperty.call(publicPages, key)) {
    return { title: BRAND_NAME, description: '', canonical: '' }
  }
  const page = publicPages[key]
  return {
    title: key === '/' ? BRAND_NAME + '｜' + page.title : page.title + '｜' + BRAND_NAME,
    description: page.description,
    canonical: siteOrigin + key,
  }
}
