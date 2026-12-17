<template>
  <section class="creation-demo" aria-label="功能效果示例">
    <header class="creation-demo__heading">
      <h2>{{ demo.title }}</h2>
      <p>{{ demo.description }}</p>
    </header>
    <div class="creation-demo__showcase">
      <div v-if="tool === 'product-retouch'" class="retouch-demo" aria-label="商品精修前后对比">
        <img src="https://storage.pixpix.media/pixpix/frontend/images/tools/product-retouch-3-1.webp" alt="商品精修原图" />
        <img src="https://storage.pixpix.media/pixpix/frontend/images/tools/product-retouch-3-2.webp" alt="商品精修效果图" />
      </div>
      <div v-else-if="tool === 'video-remix'" class="remix-demo">
          <div class="remix-demo__item">
            <span class="remix-demo__label">参考视频</span>
            <video src="https://storage.pixpix.media/pixpix/frontend/images/tools/video-replicate-similar-1-2-1.mp4" aria-label="参考视频" controls playsinline preload="metadata" @play="pauseOtherVideo" />
          </div>
          <img class="remix-demo__arrow" src="https://storage.pixpix.media/releases/_next/static/media/carousel-arrow.15895582.svg" alt="" aria-hidden="true" />
          <div class="remix-demo__item">
            <span class="remix-demo__label">复刻视频</span>
            <video src="https://storage.pixpix.media/pixpix/frontend/images/tools/video-replicate-similar-1-2-2.mp4" aria-label="复刻视频" controls playsinline preload="metadata" @play="pauseOtherVideo" />
          </div>
      </div>
      <div v-else class="creation-demo__image">
        <img :src="imageAssetUrl(`creation-demo/${demo.asset}.png`)" :alt="demo.alt" />
      </div>
      <div
        v-if="demo.labels.length && tool !== 'video-remix'"
        class="creation-demo__labels"
        :class="{
          'creation-demo__labels--two': demo.labels.length === 2,
          'creation-demo__labels--three': demo.labels.length === 3,
        }"
      >
        <span v-for="label in demo.labels" :key="label">{{ label }}</span>
      </div>
    </div>
    <p class="creation-demo__hint">
      上传你的素材，开始创作。以上为功能展示示例，实际效果以生成结果为准。
    </p>
  </section>
</template>
<script setup lang="ts">
import { imageAssetUrl } from '@/lib/image-assets'
import { computed } from 'vue'
interface Props {
  tool?: string
}
const props = defineProps<Props>()
function pauseOtherVideo(event: Event) {
  const current = event.target as HTMLVideoElement
  current.closest('.remix-demo')?.querySelectorAll('video').forEach(video => {
    if (video !== current) video.pause()
  })
}
const demos = {
  'product-retouch': {
    title: 'AI 商品精修',
    description: 'AI 自动分析并优化画质、去除瑕疵、增强细节，一键提升商品图质感。',
    asset: 'retouch',
    alt: '商品原图与精修效果对比示例',
    labels: ['原图', '精修图'],
  },
  'product-set': {
    title: 'AI 商品套图',
    description: '上传商品原图，生成主图、卖点解析、细节特写和商品规格，让商品展示更完整。',
    asset: 'product-set-coffee',
    alt: '奶油白咖啡机商品原图，以及主图、卖点解析、细节特写和商品规格四张套图示例',
    labels: [],
  },
  image: {
    title: 'AI 生图',
    description: '描述你想象中的画面，让灵感成为看得见的作品。',
    asset: 'remix',
    alt: '三种配色与环境下的原创包袋创意摄影示例',
    labels: ['创意画面', '产品质感', '场景表达'],
  },
  video: {
    title: 'AI 视频',
    description: '从文字或参考素材出发，创作你的视频画面。',
    asset: 'remix',
    alt: '包袋创意摄影的静态视频视觉方向示例',
    labels: ['视觉方向', '主体展示', '场景氛围'],
  },
  'product-video': {
    title: 'AI 带货视频',
    description: '上传商品素材，描述卖点，开始创作你的商品短片。',
    asset: 'remix',
    alt: '包袋带货视频的静态视觉方向示例',
    labels: ['商品展示', '质感镜头', '使用场景'],
  },
  'image-remix': {
    title: '爆款图复刻',
    description: '上传商品原图与参考图，用你的商品重新演绎喜欢的视觉风格。',
    asset: 'remix',
    alt: '原创包袋示例：参考构图、替换商品与重新演绎的场景',
    labels: ['参考画面', '高度复刻', '参考风格'],
  },
  'detail-page': {
    title: 'A+ 详情页',
    description: '从一件商品出发，展开主视觉、细节与使用场景的完整表达。',
    asset: 'detail',
    alt: '白色游戏手柄的商品原图与蓝色主题详情页展示',
    labels: ['商品原图', '主视觉与细节', '使用场景与更多角度'],
  },
  'virtual-try-on': {
    title: 'AI 模特穿戴',
    description: '锁定同一人物与整套搭配，让姿势、景别与场景自然变化。',
    asset: 'wear',
    alt: '橙色大衣与同一模特的三种穿戴姿势',
    labels: ['服装原图', '全身穿搭', '姿势变化', '近景展示'],
  },
  'fashion-set': {
    title: 'AI 服装组图',
    description: '把服装原图转化为人台展示、细节特写与模特穿搭。',
    asset: 'fashion',
    alt: '粉色条纹衬衫与棕色半裙的原图、人台、细节和穿搭示例',
    labels: ['商品原图', '人台展示', '细节特写', '模特穿搭'],
  },
  'video-remix': {
    title: 'AI 视频复刻',
    description: '上传参考视频与商品素材，用新的商品演绎参考画面的视觉风格。',
    asset: 'remix',
    alt: '包袋广告参考画面与商品替换的静态示例',
    labels: ['参考画面', '替换商品', '风格演绎'],
  },
}
const demo = computed(() => demos[props.tool as keyof typeof demos] || demos['image-remix'])
</script>
<style scoped lang="scss">
.retouch-demo {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  gap: clamp(12px, 2vw, 24px);
  min-height: 0;
  img {
    display: block;
    width: 100%;
    max-height: min(640px, calc(100dvh - var(--app-header-height) - 280px));
    object-fit: contain;
    border-radius: 18px;
    background: var(--color-surface-0);
  }
}
.remix-demo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(32px, 6vw, 80px) minmax(0, 1fr);
  align-items: center;
  justify-content: center;
  gap: clamp(12px, 2vw, 28px);
  width: min(100%, 800px);
  margin: auto;
  min-height: 0;
  &__item { position: relative; min-width: 0; overflow: hidden; border-radius: 20px; }
  &__label { position: absolute; inset: 12px 12px auto auto; z-index: 1; padding: 5px 10px; border-radius: 999px; background: var(--color-media-veil); color: var(--color-on-media); font-size: 14px; pointer-events: none; }
  video { display: block; width: 100%; max-height: min(600px, calc(100dvh - var(--app-header-height) - 220px)); aspect-ratio: 9 / 16; object-fit: cover; background: var(--color-surface-2); }
  .remix-demo__arrow { width: 100%; height: auto; }
}
@media (max-width: 600px) {
  .remix-demo { gap: 8px; grid-template-columns: minmax(0, 1fr) 28px minmax(0, 1fr); &__label { inset: 8px 8px auto auto; font-size: 11px; padding: 4px 7px; } }
}
.creation-demo {
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  color: var(--color-ink-primary);
  &__heading {
    text-align: center;
    margin-bottom: 16px;
  }
  h2 {
    margin: 0 0 8px;
    font-size: clamp(24px, 2.6vw, 36px);
    font-weight: 650;
    line-height: 1.25;
    letter-spacing: -0.04em;
  }
  &__heading p {
    margin: 0;
    font-size: 14px;
    line-height: 1.8;
    color: var(--color-ink-secondary);
  }
  &__showcase {
    padding: clamp(12px, 1.5vw, 20px);
    border-radius: 28px;
    background: var(--color-surface-1);
  }
  &__image {
    overflow: hidden;
    border-radius: 18px;
    background: var(--color-surface-0);
  }
  &__image > img {
    display: block;
    width: 100%;
    height: auto;
  }
  &__labels {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    padding-top: 10px;
    text-align: center;
    font-size: 12px;
    color: var(--color-ink-secondary);
  }
  &__labels--two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  &__labels--three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  &__hint {
    margin: 12px 0 0;
    text-align: center;
    color: var(--color-ink-muted);
    font-size: 12px;
    line-height: 1.8;
  }
  @media (min-width: 961px) and (min-height: 601px) {
    // 使用工作区可用高度分配图片空间，始终完整显示，避免图片自然高度撑出首屏。
    display: flex;
    flex-direction: column;
    height: calc(100dvh - var(--app-header-height) - 2 * var(--creation-pane-padding, 20px));
    min-height: 0;
    box-sizing: border-box;
    &__heading,
    &__hint {
      flex-shrink: 0;
    }
    &__showcase {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
    &__labels {
      flex-shrink: 0;
    }
    &__image,
    .retouch-demo,
    .remix-demo {
      flex: 1;
      min-height: 0;
    }
    &__image > img,
    .retouch-demo img {
      height: 100%;
      max-height: none;
      object-fit: contain;
    }
  }
  @media (max-width: 600px) {
    &__labels {
      font-size: 10px;
    }
    &__heading p {
      font-size: 12px;
    }
  }
}
</style>
