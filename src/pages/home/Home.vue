<template>
  <div class="workbench-home">
    <section class="home-hero">
      <h1>AI 视频翻译，<span>让海外买家听懂商品讲解</span></h1>
      <p class="home-hero__description">
        翻译视频字幕，生成多语言配音。
        <router-link :to="translationPath">对比中英示例，开始翻译 <ArrowRightOutlined /></router-link>
      </p>
      <div class="home-composer-shell">
        <div class="home-composer__modes" aria-label="创作方式">
          <button
            v-for="item in modes"
            :key="item.path"
            type="button"
            :class="{ active: mode === item.path }"
            :aria-pressed="mode === item.path"
            @click="mode = item.path"
          >
            <component :is="item.icon" />{{ item.label }}
          </button>
        </div>
        <form class="home-composer" @submit.prevent="startCreation">
          <label for="home-creative-prompt" class="home-composer__label">创作需求</label>
          <div class="home-composer__body">
            <router-link
              class="home-composer__upload"
              @click="requireUploadLogin"
              :to="{ path: mode, query: buildTargetQuery(false) }"
              aria-label="添加商品素材"
              title="添加商品素材"
              ><PlusOutlined
            /></router-link>
            <textarea
              id="home-creative-prompt"
              v-model="draft"
              maxlength="1000"
              aria-label="创作需求"
              placeholder="描述你想创作的内容，比如：为咖啡机制作一组温暖自然的商品图…"
            />
          </div>
          <div class="home-composer__footer">
            <div class="home-composer__pills">
              <Popover
                v-model:open="modelPopOpen"
                trigger="click"
                placement="bottomLeft"
                :overlay-inner-style="{ padding: '6px' }"
              >
                <template #content>
                  <div class="home-composer__pop-list">
                    <button
                      v-for="m in activeModels"
                      :key="m.id"
                      type="button"
                      class="home-composer__pop-item"
                      :class="{ active: m.id === selectedModelId, disabled: m.disabled }"
                      :disabled="m.disabled === true"
                      @click="selectModel(m.id)"
                    >
                      <span>{{ m.name }}</span>
                      <CheckOutlined v-if="m.id === selectedModelId" />
                    </button>
                  </div>
                </template>
                <button type="button" class="home-composer__pill">
                  <ApertureIcon />
                  <span>{{ selectedModelName }}</span>
                  <DownOutlined class="home-composer__chevron" />
                </button>
              </Popover>
              <Popover
                v-model:open="paramsPopOpen"
                trigger="click"
                placement="bottomLeft"
                :overlay-inner-style="{ padding: '16px', width: '380px', borderRadius: '16px' }"
              >
                <template #content>
                  <div class="home-composer__params-pop">
                    <div v-if="mode === '/image'" class="home-composer__param-row">
                      <span class="home-composer__param-label">输出格式</span>
                      <div class="home-composer__segmented">
                        <button
                          v-for="fmt in ['PNG', 'JPEG', 'WEBP']"
                          :key="fmt"
                          type="button"
                          :class="{ active: imageFormat === fmt }"
                          @click="imageFormat = fmt"
                        >
                          {{ fmt }}
                        </button>
                      </div>
                    </div>
                    <div class="home-composer__param-row">
                      <span class="home-composer__param-label">比例</span>
                      <div class="home-composer__ratio-grid">
                        <button
                          v-for="r in ratioOptions"
                          :key="r"
                          type="button"
                          class="home-composer__ratio-item"
                          :class="{ active: ratio === r }"
                          @click="ratio = r"
                        >
                          <span
                            class="home-composer__ratio-box"
                            :style="ratioBoxStyle(r)"
                            aria-hidden="true"
                          />
                          <span class="home-composer__ratio-text">{{ r }}</span>
                        </button>
                      </div>
                    </div>
                    <div v-if="resolutionOptions.length" class="home-composer__param-row">
                      <span class="home-composer__param-label">清晰度</span>
                      <div class="home-composer__segmented">
                        <button
                          v-for="res in resolutionOptions"
                          :key="res"
                          type="button"
                          :class="{ active: resolution === res }"
                          @click="resolution = res"
                        >
                          {{ res }}
                        </button>
                      </div>
                    </div>
                    <div v-if="mode === '/product-video'" class="home-composer__param-row">
                      <span class="home-composer__param-label">时长</span>
                      <div class="home-composer__segmented">
                        <button
                          v-for="d in [5, 10, 15]"
                          :key="d"
                          type="button"
                          :class="{ active: duration === d }"
                          @click="duration = d"
                        >
                          {{ d }}s
                        </button>
                      </div>
                    </div>
                  </div>
                </template>
                <button type="button" class="home-composer__pill">
                  <span>{{ paramsSummary }}</span>
                  <DownOutlined class="home-composer__chevron" />
                </button>
              </Popover>
            </div>
            <button
              type="submit"
              class="home-composer__submit"
              :disabled="!isLoggedIn || !draft.trim()"
              :class="{ 'is-ready': isLoggedIn && Boolean(draft.trim()) }"
            >
              <SparklesIcon />
              <span>{{ submitPointsLabel }}</span>
            </button>
          </div>
        </form>
      </div>
      <nav class="home-shortcuts" aria-label="常用工具">
        <router-link v-for="item in shortcuts" :key="item.path" :to="item.path">
          <span class="home-shortcuts__icon"><component :is="item.icon" /></span>
          <span>{{ item.label }}</span>
        </router-link>
      </nav>
    </section>
    <ToolCatalog title="热门工具" :image-overrides="toolImages" showcase />
    <HomeShowcases />
    <!-- <HomeExplore /> -->
    <HomePlaybook />
  </div>
</template>
<script setup lang="ts">
import { promptPath, translationGuidePath, translationPath } from '@/lib/sitePages'
import { imageAssetUrl } from '@/lib/image-assets'
import { computed, defineComponent, h, onMounted, ref, watch } from 'vue'
import { Popover } from 'ant-design-vue'
import HomeShowcases from './HomeShowcases.vue'
import { useRouter } from 'vue-router'
import {
  ArrowRightOutlined,
  FormOutlined,
  TranslationOutlined,
  CheckOutlined,
  DownOutlined,
  PlusOutlined,
  PictureOutlined,
  VideoCameraOutlined,
  LinkOutlined,
  AudioOutlined,
  FolderOpenOutlined,
} from '@ant-design/icons-vue'
import ToolCatalog from '@/components/tools/ToolCatalog.vue'
import HomeExplore from './HomeExplore.vue'
import HomePlaybook from './HomePlaybook.vue'
import { useAuth } from '@/composables/useAuth'
import {
  CommonModelType,
  fetchCommonAiModels,
  type CommonAiModelItem,
} from '@/service/api/ai-model'
import { modelQuote, useModelPoints } from '@/composables/useModelPoints'
const ApertureIcon = defineComponent({
  render: () =>
    h(
      'svg',
      {
        viewBox: '0 0 24 24',
        width: 16,
        height: 16,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.8,
      },
      [
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('path', {
          d: 'M14.31 8l5.74 9.94M9.69 8h11.48M7.38 12l5.74-9.94M9.69 16L3.95 6.06M14.31 16H2.83M16.62 12l-5.74 9.94',
        }),
      ]
    ),
})
const SparklesIcon = defineComponent({
  render: () =>
    h(
      'svg',
      {
        viewBox: '0 0 24 24',
        width: 16,
        height: 16,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.8,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      },
      [
        h('path', { d: 'M11 3l1.6 4.4L17 9l-4.4 1.6L11 15l-1.6-4.4L5 9l4.4-1.6L11 3z' }),
        h('path', { d: 'M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z' }),
      ]
    ),
})
const router = useRouter()
const { isLoggedIn, openLogin } = useAuth()
const draft = ref('')
const mode = ref('/image')
const modelPopOpen = ref(false)
const paramsPopOpen = ref(false)
const imageModels = ref<CommonAiModelItem[]>([])
const videoModels = ref<CommonAiModelItem[]>([])
const selectedModelId = ref<number>()
const imageFormat = ref('PNG')
const ratio = ref('16:9')
const resolution = ref('1K')
const duration = ref(5)
const FALLBACK_IMAGE_MODELS: CommonAiModelItem[] = [
  {
    id: -1,
    name: 'GPT Image 2.6 Sunburst',
    ratio: ['1:1', '16:9', '9:16', '3:4', '4:3'],
    resolution: ['1K', '2K'],
  },
]
const FALLBACK_VIDEO_MODELS: CommonAiModelItem[] = [
  { id: -2, name: 'Seedance 2.0', ratio: ['16:9', '9:16', '1:1'], resolution: ['720p', '1080p'] },
]
const activeModels = computed(() => {
  const list = mode.value === '/product-video' ? videoModels.value : imageModels.value
  return list.length
    ? list
    : mode.value === '/product-video'
    ? FALLBACK_VIDEO_MODELS
    : FALLBACK_IMAGE_MODELS
})
const currentModel = computed(
  () => activeModels.value.find((m) => m.id === selectedModelId.value) || activeModels.value[0]
)
const selectedModelName = computed(() => currentModel.value?.name || '选择模型')
const ratioOptions = computed(() =>
  currentModel.value?.ratio?.length ? currentModel.value.ratio : ['1:1', '16:9', '9:16']
)
const resolutionOptions = computed(() =>
  currentModel.value?.resolution?.length
    ? currentModel.value.resolution
    : mode.value === '/product-video'
    ? ['720p', '1080p']
    : ['1K', '2K']
)
const paramsSummary = computed(() =>
  mode.value === '/image'
    ? `${imageFormat.value} · ${ratio.value} · ${resolution.value} `
    : `${ratio.value} · ${resolution.value} · ${duration.value}s `
)
const homePoints = useModelPoints(() =>
  modelQuote(currentModel.value, {
    resolution: resolution.value,
    ratio: ratio.value,
    duration: duration.value,
    imageCount: 0,
    outputFormat: mode.value === '/image' ? imageFormat.value.toLowerCase() : undefined,
    referenceVideo: false,
    generateAudio: true,
  })
)
const submitPointsLabel = computed(() =>
  homePoints.value == null ? '—' : String(homePoints.value)
)
function syncDefaultSelections() {
  const first = activeModels.value.find((m) => !m.disabled) || activeModels.value[0]
  selectedModelId.value = first?.id
  ratio.value = ratioOptions.value.includes('16:9') ? '16:9' : ratioOptions.value[0] || '1:1'
  resolution.value = resolutionOptions.value[0] || (mode.value === '/product-video' ? '720p' : '1K')
}
function ratioBoxStyle(r: string) {
  const [w, h] = r.split(':').map(Number)
  if (!w || !h) return { width: '14px', height: '14px' }
  const max = 16
  const scale = w >= h ? max / w : max / h
  return {
    width: `${Math.max(6, Math.round(w * scale))}px`,
    height: `${Math.max(6, Math.round(h * scale))}px`,
  }
}
function selectModel(id: number) {
  selectedModelId.value = id
  modelPopOpen.value = false
  if (!ratioOptions.value.includes(ratio.value)) ratio.value = ratioOptions.value[0] || '1:1'
  if (resolutionOptions.value.length && !resolutionOptions.value.includes(resolution.value))
    resolution.value = resolutionOptions.value[0]
}
async function loadComposerModels() {
  try {
    const [imgs, vids] = await Promise.all([
      fetchCommonAiModels(CommonModelType.IMAGE),
      fetchCommonAiModels(CommonModelType.VIDEO, undefined, true),
    ])
    imageModels.value = imgs || []
    videoModels.value = vids || []
    syncDefaultSelections()
  } catch {}
}
watch(mode, syncDefaultSelections)
watch(isLoggedIn, (loggedIn) => {
  if (loggedIn) void loadComposerModels()
})
onMounted(() => {
  syncDefaultSelections()
  void loadComposerModels()
})
const modes = [
  { label: '图片创作', path: '/image', icon: PictureOutlined },
  { label: '视频创作', path: '/product-video', icon: VideoCameraOutlined },
]
const shortcuts = [
  { label: '视频翻译指南', path: translationGuidePath, icon: TranslationOutlined },
  { label: '商品图提示词', path: promptPath, icon: FormOutlined },
  { label: '链接解析', path: '/media-parser', icon: LinkOutlined },
  // { label: '音频创作', path: '/audio', icon: AudioOutlined },
  { label: '资产库', path: '/agent-lib', icon: FolderOpenOutlined },
]
const toolImages: Record<string, string> = {
  'detail-page': imageAssetUrl('creation-demo/detail.png'),
  'image-remix': imageAssetUrl('creation-demo/remix.png'),
  'virtual-try-on': imageAssetUrl('creation-demo/wear.png'),
  'fashion-set': imageAssetUrl('creation-demo/fashion.png'),
}
function buildTargetQuery(autoGenerate: boolean): Record<string, string> {
  const q: Record<string, string> = {}
  if (draft.value.trim()) q.prompt = draft.value.trim()
  if (selectedModelId.value && selectedModelId.value > 0) q.modelId = String(selectedModelId.value)
  if (ratio.value) q.ratio = ratio.value
  if (resolution.value) q.resolution = resolution.value
  if (mode.value === '/image' && imageFormat.value) q.outputFormat = imageFormat.value.toLowerCase()
  if (mode.value === '/product-video' && duration.value) q.duration = String(duration.value)
  if (autoGenerate && draft.value.trim()) q.autoGenerate = '1'
  return q
}
function requireUploadLogin(event: MouseEvent) {
  if (isLoggedIn.value) return
  event.preventDefault()
  openLogin()
}
function startCreation() {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }
  router.push({ path: mode.value, query: buildTargetQuery(true) })
}
</script>
<style scoped lang="scss">
.workbench-home {
  max-inline-size: 1560px;
  margin-inline: auto;
  padding: 32px clamp(20px, 3.8vw, 64px) 48px;
  color: var(--color-ink-primary);
}
.home-hero {
  position: relative;
  isolation: isolate;
  max-inline-size: 1000px;
  margin: 0 auto 24px;
  padding-block: 32px 24px;
  text-align: center;
  animation: fade-up 0.45s var(--motion-ease) both;
  &::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: -32px -7vw -16px;
    border-radius: 48px;
    background: radial-gradient(circle, var(--color-workbench-dot) 1px, transparent 1.2px) 0 0 /
        22px 22px,
      linear-gradient(140deg, var(--color-workbench-tint), transparent 70%);
    mask-image: linear-gradient(to bottom, var(--color-ink-primary), transparent);
    pointer-events: none;
  }
  h1 {
    margin: 0;
    font-size: clamp(1.875rem, 1rem + 2.6vw, 3.375rem);
    font-weight: 700;
    letter-spacing: -0.045em;
    line-height: 1.35;
  }
  h1 span {
    position: relative;
    display: inline-block;
    color: var(--color-workbench-blue);
    background: linear-gradient(110deg, var(--color-workbench-blue), var(--color-workbench-cyan));
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  h1 span::after {
    content: '';
    position: absolute;
    inset: auto 2px -9px;
    block-size: 5px;
    border-radius: 50%;
    background: linear-gradient(90deg, var(--color-workbench-cyan), var(--color-workbench-blue));
    transform: rotate(-2deg);
    opacity: 0.75;
  }
  &__description {
    margin: 24px 0 40px;
    font-size: 15px;
    line-height: 1.8;
    color: var(--color-ink-secondary);
    a {
      display: inline-block;
      color: var(--color-workbench-blue);
      &:hover {
        text-decoration: underline;
      }
    }
  }
}
.home-composer-shell {
  text-align: start;
}
.home-shortcuts {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: clamp(28px, 6vw, 80px);
  margin-block-start: 32px;
  a {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    min-inline-size: 64px;
    padding: 4px;
    border-radius: 12px;
    color: var(--color-ink-secondary);
    font-size: 13px;
    text-decoration: none;
    transition: color 0.2s;
  }
  &__icon {
    display: grid;
    place-items: center;
    inline-size: 52px;
    block-size: 52px;
    border: 1px solid var(--color-border-whisper);
    border-radius: 16px;
    background: var(--color-surface-0);
    color: var(--color-workbench-blue);
    font-size: 24px;
    transition: transform 0.2s, border-color 0.2s;
  }
  a:hover {
    color: var(--color-workbench-blue);
  }
  a:hover .home-shortcuts__icon {
    border-color: var(--color-workbench-line);
    transform: translateY(-2px);
  }
  a:focus-visible {
    outline: 2px solid var(--color-workbench-blue);
    outline-offset: 4px;
  }
  @media (prefers-reduced-motion: reduce) {
    a,
    &__icon {
      transition: none;
    }
    a:hover .home-shortcuts__icon {
      transform: none;
    }
  }
}
.home-composer {
  position: relative;
  padding: 24px;
  border: 1px solid var(--color-workbench-line);
  border-radius: 0 28px 28px;
  background: var(--color-surface-0);
  box-shadow: var(--shadow-workbench);
  &__modes {
    display: flex;
    align-items: stretch;
    gap: 6px;
    padding-inline-start: 0;
    margin-block-end: -1px;
  }
  &__modes button {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    min-block-size: 52px;
    padding: 12px 28px;
    border: 1px solid var(--color-border-whisper);
    border-radius: 20px 20px 0 0;
    background: var(--color-surface-1);
    color: var(--color-ink-secondary);
    cursor: pointer;
    font-size: 15px;
    transition: color 0.2s, background 0.2s;
  }
  &__modes button:hover {
    color: var(--color-workbench-blue);
    background: var(--color-workbench-tint);
  }
  &__modes button.active {
    z-index: 1;
    color: var(--color-workbench-blue);
    border-color: var(--color-workbench-line);
    border-block-end-color: var(--color-surface-0);
    background: var(--color-surface-0);
    font-weight: 600;
  }
  &__modes .active::after {
    content: '';
    position: absolute;
    inset: auto 36% 6px;
    block-size: 3px;
    border-radius: 50%;
    background: var(--color-workbench-cyan);
  }
  &__body {
    display: flex;
    align-items: flex-start;
    gap: 20px;
    min-inline-size: 0;
  }
  &__upload {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    inline-size: 56px;
    block-size: 56px;
    margin-block-start: 4px;
    border: 1px dashed var(--color-workbench-line);
    border-radius: 14px;
    background: var(--color-workbench-tint);
    color: var(--color-workbench-blue);
    font-size: 25px;
    transition: border-color 0.2s, background 0.2s;
  }
  &__upload:hover {
    border-color: var(--color-workbench-blue);
    background: var(--color-surface-0);
  }
  textarea {
    flex: 1;
    min-inline-size: 0;
    inline-size: 100%;
    min-block-size: 128px;
    max-block-size: 280px;
    resize: vertical;
    padding: 8px 0;
    border: 0;
    background: transparent;
    color: var(--color-ink-primary);
    font: inherit;
    font-size: 16px;
    line-height: 1.8;
  }
  textarea:focus {
    outline: none;
  }
  textarea::placeholder {
    color: var(--color-ink-muted);
  }
  &__footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    margin-block-start: 14px;
  }
  &__pills {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
  &__pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    block-size: 36px;
    padding: 0 14px;
    border: 1px solid var(--color-border-whisper);
    border-radius: 999px;
    background: var(--color-surface-0);
    font: inherit;
    font-size: 13px;
    color: var(--color-ink-primary);
    cursor: pointer;
    transition: border-color 0.2s, background 0.2s;
    &:hover {
      border-color: var(--color-workbench-line);
      background: var(--color-surface-1);
    }
  }
  &__chevron {
    font-size: 11px;
    color: var(--color-ink-tertiary);
  }
  &__submit {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    block-size: 36px;
    padding: 0 16px;
    border: 0;
    border-radius: 999px;
    color: var(--color-on-media);
    background: #8f8f8f;
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: background 0.2s, filter 0.2s, transform 0.2s;
  }
  &__submit.is-ready {
    background: var(--color-workbench-blue);
  }
  &__submit:hover {
    filter: brightness(1.06);
    transform: translateY(-1px);
  }
  &__submit:active {
    transform: translateY(1px);
  }
  &__pop-list {
    display: flex;
    flex-direction: column;
    min-width: 200px;
    max-height: 260px;
    overflow-y: auto;
    gap: 2px;
  }
  &__pop-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 10px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    font: inherit;
    font-size: 13px;
    color: var(--color-ink-primary);
    text-align: left;
    cursor: pointer;
    &:hover:not(:disabled) {
      background: var(--color-surface-1);
    }
    &.active {
      color: var(--color-workbench-blue);
      background: var(--color-workbench-tint);
      font-weight: 500;
    }
    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  }
  &__params-pop {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  &__param-row {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  &__param-label {
    font-size: 13px;
    color: #595959;
  }
  &__segmented {
    display: flex;
    padding: 3px;
    border-radius: 10px;
    background: #f5f5f5;
    gap: 2px;
    button {
      flex: 1;
      height: 34px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      font: inherit;
      font-size: 13px;
      color: #737373;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
      &:hover:not(.active) {
        color: #262626;
      }
      &.active {
        background: #e8e8e8;
        color: #141414;
        font-weight: 500;
      }
    }
  }
  &__ratio-grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
  }
  &__ratio-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 62px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    font: inherit;
    cursor: pointer;
    transition: background 0.15s, box-shadow 0.15s;
    &:hover:not(.active) {
      background: #f7f7f7;
    }
    &.active {
      background: #f3f3f3;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    }
  }
  &__ratio-box {
    display: block;
    border: 1.5px solid #8c8c8c;
    border-radius: 3px;
    box-sizing: border-box;
  }
  &__ratio-item.active &__ratio-box {
    border-color: #141414;
    border-width: 1.8px;
  }
  &__ratio-text {
    font-size: 12px;
    color: #737373;
    line-height: 1;
  }
  &__ratio-item.active &__ratio-text {
    color: #141414;
    font-weight: 600;
  }
}
.workbench-home :deep(.tool-catalog header) {
  margin-block-end: 18px;
}
.workbench-home :deep(.tool-catalog h2) {
  font-size: 21px;
  margin: 0;
}
.workbench-home :deep(.tool-catalog header p) {
  display: none;
}
.workbench-home :deep(.tool-catalog__grid) {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}
@media (max-width: 1450px) {
  .workbench-home :deep(.tool-catalog__grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 1100px) {
  .workbench-home :deep(.tool-catalog__grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 600px) {
  .workbench-home {
    padding: 24px 16px 36px;
  }
  .home-hero {
    padding-block: 16px;
    margin-block-end: 40px;
  }
  .home-shortcuts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .home-hero h1 span {
    display: block;
    font-size: clamp(20px, 6.5vw, 30px);
  }
  .home-hero__description {
    margin-block: 20px 28px;
  }
  .home-hero__description {
    font-size: 13px;
  }
  .home-composer {
    padding: 18px 16px;
    border-radius: 0 20px 20px;
  }
  .home-composer__body {
    gap: 12px;
  }
  .home-composer__upload {
    inline-size: 40px;
    block-size: 40px;
    font-size: 22px;
  }
  .home-composer textarea {
    font-size: 14px;
    min-block-size: 130px;
  }
  .home-composer__modes {
    gap: 4px;
  }
  .home-composer__modes button {
    flex: 1;
    min-inline-size: 0;
    padding: 10px 8px;
    font-size: 12px;
    gap: 5px;
    border-radius: 14px 14px 0 0;
  }
  .home-composer__footer button {
    gap: 10px;
    padding-inline: 14px;
  }
  .workbench-home :deep(.tool-catalog header) {
    flex-direction: row;
    align-items: center;
    gap: 8px;
  }
  .workbench-home :deep(.tool-catalog__filters button) {
    padding-inline: 10px;
    min-block-size: 36px;
  }
  .workbench-home :deep(.tool-catalog__grid) {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .home-hero {
    animation: none;
  }
  *,
  *::before,
  *::after {
    transition: none !important;
  }
}
</style>
