<template>
  <PageContainer flush class-name="film-page">
    <div class="film-layout creation-workbench">
      <form class="film-editor creation-form" aria-label="商品视频生成" @submit.prevent="submit">
        <div class="film-editor-scroll creation-form__body scroll-area">
          <section class="film-section creation-section">
            <h2>
              <span
                >上传商品图
                <!-- <span class="film-required">（必填）</span> -->
              </span>
              <span class="film-muted">支持 1-3 张图片</span>
            </h2>
            <ImageUpload
              preview
              require-login
              save-to-library
              :max-count="3"
              :file-size="10"
              :existing-urls="images"
              empty-desc="同一商品，JPG / PNG / WebP，单张不超过10MB"
              @upload-complete="images = $event"
              @uploading-change="uploading = $event"
            />
            <p v-if="referenceError" class="film-muted" role="alert">{{ referenceError }}</p>
          </section>
          <section class="film-section creation-section">
            <div class="film-settings">
              <label for="film-market"
                >市场地区<Select
                  id="film-market"
                  v-model:value="market"
                  class="film-control"
                  :options="marketOptions"
                  :disabled="!isLoggedIn || busy" /></label
              ><label for="film-language"
                >语言<Select
                  id="film-language"
                  v-model:value="language"
                  class="film-control"
                  :options="languageOptions"
                  :disabled="!isLoggedIn || busy"
              /></label>
            </div>
            <label for="film-ratio">视频比例</label>
            <Select
              id="film-ratio"
              v-model:value="ratio"
              class="film-control"
              :options="ratioOptions"
              :disabled="!isLoggedIn || busy"
            />
            <label id="film-duration-label" for="film-duration">时长 {{ duration }}s</label>
            <Slider
              id="film-duration"
              v-model:value="duration"
              class="film-control"
              :min="minDuration"
              :max="maxDuration"
              :step="1"
              aria-label-for-handle="视频时长"
              :tooltip-open="false"
              :disabled="!isLoggedIn || busy"
            />
            <div class="film-parameters">
              <div class="film-settings">
                <label for="film-model"
                  >模型<Select
                    id="film-model"
                    v-model:value="modelId"
                    class="film-control"
                    :options="modelOptions"
                    :loading="loading"
                    :disabled="!isLoggedIn || busy"
                    placeholder="选择图生视频模型"
                /></label>
                <label for="film-resolution"
                  >分辨率<Select
                    id="film-resolution"
                    v-model:value="resolution"
                    class="film-control"
                    :options="resolutionOptions"
                    :disabled="!isLoggedIn || busy"
                /></label>
              </div>
            </div>
          </section>
          <section class="film-section creation-section">
            <header class="film-section-heading">
              <h2>
                <label for="film-facts"
                  >商品卖点 &amp; 要求
                  <!-- <span class="film-required">（必填）</span> -->
                </label>
              </h2>
              <AiWriteButton
                :loading="analyzing"
                :disabled="!isLoggedIn || !images.length || busy || uploading"
                @click="analyze"
              />
            </header>
            <Input.TextArea
              id="film-facts"
              v-model:value="facts"
              :rows="4"
              :maxlength="1500"
              placeholder="请填写商品名称及有依据的卖点或要求，也可上传后使用 AI 帮写"
              aria-required="true"
              show-count
              :disabled="!isLoggedIn || busy"
            />
            <p class="film-muted">
              请填写商品名称及有依据的卖点或要求，核对 AI 帮写结果后再生成视频。
            </p>
          </section>
          <section class="film-section creation-section">
            <h2>
              <span
                >视频类型
                <!-- <span class="film-required">（必填）</span> -->
              </span>
              <span class="film-muted">单选，生成1条视频</span>
            </h2>
            <Radio.Group
              v-model:value="selectedType"
              class="film-types"
              aria-label="视频类型，单选"
              :disabled="!isLoggedIn || busy"
              ><Radio
                v-for="option in typeOptions"
                :key="option.value"
                class="film-type"
                :class="{ 'film-type--selected': selectedType === option.value }"
                :value="option.value"
                >{{ option.label }}</Radio
              ></Radio.Group
            >
          </section>
          <section class="film-section creation-section">
            <ModelImagePanel
              v-model:urls="modelImages"
              :models="imageModels"
              :models-loading="imageModelsLoading"
              :disabled="analyzing || submitting || uploading"
              @busy="modelBusy = $event"
              @description="modelDescription = $event"
            />
            <p v-if="modelLoadError" class="film-muted" role="alert">{{ modelLoadError }}</p>
            <Button
              v-if="modelImages.length"
              html-type="button"
              type="text"
              :disabled="!isLoggedIn || busy"
              @click="modelImages = []"
              >移除模特形象</Button
            >
            <p class="film-muted">
              形象设置会直接用于脚本，无需先生成图片。生成或上传模特图可进一步固定人物外貌；AI生成模特图单独计费。
            </p>
          </section>
        </div>
        <Button v-if="isLoggedIn && configFailed" @click="loadFilmConfig">重新加载成片配置</Button>
        <footer class="film-submit creation-form__footer">
          <Button
            type="primary"
            html-type="submit"
            size="large"
            block
            :disabled="!isLoggedIn || loading || busy || uploading || !!validationError"
            >生成视频（1条 · {{ pointsText }}）</Button
          >
          <span v-if="isLoggedIn" role="status">{{
            uploading
              ? '商品图正在上传，请稍候'
              : validationError || error || '后台自动规划脚本并生成视频，按模型实际返回结算'
          }}</span>
        </footer>
      </form>
      <section class="film-results creation-results" aria-label="我的成片">
        <Button v-if="isLoggedIn && historyFailed" @click="refresh">重新加载成片记录</Button>
        <div
          ref="resultsPanel"
          class="film-results-scroll scroll-area"
          :class="{ 'film-results-scroll--examples': !tasks.length && !submitting }"
        >
          <div v-if="!tasks.length && !submitting" class="film-examples" aria-label="商品视频示例">
            <div v-for="(url, index) in exampleVideos" :key="url" class="film-example">
              <video
                v-if="!failedExamples.has(url)"
                :src="url"
                :aria-label="`视频示例${index + 1}`"
                tabindex="0"
                muted
                loop
                playsinline
                preload="metadata"
                @error="failedExamples.add(url)"
                @loadedmetadata="seekExample"
                @pointerenter="playExample"
                @pointerleave="pauseExample"
                @focus="playExample"
                @blur="pauseExample"
              />
              <div v-else class="film-example__error" role="status">
                <span>示例暂时无法播放</span>
                <button type="button" @click="failedExamples.delete(url)">重试</button>
              </div>
            </div>
          </div>
          <div v-else class="film-task-list" aria-live="polite">
            <article v-if="submitting" class="film-task" role="status">
              <div class="film-cover">正在提交视频任务…</div>
              <strong>{{ submittedTitle || '商品视频' }}</strong>
            </article>
            <article v-for="task in tasks" :key="taskKey(task)" class="film-task">
              <button
                v-if="task.status === 20 && task.videoUrl"
                type="button"
                class="film-cover"
                :aria-label="`播放${task.creationTitle || '商品短片'}`"
                @click="selected = task"
              >
                <video
                  :src="task.videoUrl"
                  :poster="task.previewUrl !== task.videoUrl ? cosThumbnail(task.previewUrl) : undefined"
                  muted
                  playsinline
                  preload="metadata"
                  @loadedmetadata="paintThumb"
                /><PlayCircleOutlined />
                <span class="film-type-label">{{ filmType(task) }}</span>
                <span v-if="task.duration" class="studio__duration-badge"
                  >{{ task.duration }}s</span
                >
              </button>
              <div v-else class="film-processing">
                <Spin v-if="isPending(task)" /><VideoCameraOutlined v-else />
                <p>
                  {{ isPending(task) ? taskProgress(task) : task.errorMessage || '生成失败' }}
                </p>
              </div>
              <div v-if="!isPending(task)" class="film-task-info">
                <footer class="media-actions">
                  <Button
                    v-if="task.status === 20 && task.videoUrl"
                    class="media-action"
                    type="text"
                    aria-label="下载"
                    title="下载"
                    :loading="action === `download-${taskKey(task)}`"
                    :disabled="task.status !== 20 || !task.videoUrl || !!action"
                    @click="download(task)"
                    ><DownloadOutlined
                  /></Button>
                  <Popconfirm
                    v-if="!isPending(task)"
                    title="删除这条成片记录？"
                    @confirm="remove(task)"
                    ><Button
                      class="media-action media-action--danger"
                      title="删除"
                      type="text"
                      :aria-label="`删除${task.creationTitle || '商品短片'}`"
                      ><DeleteOutlined /></Button
                  ></Popconfirm>
                </footer>
              </div>
            </article>
          </div>
          <ResultPagination
            v-if="tasks.length"
            :current="page"
            :total="total"
            :page-size="15"
            :show-size-changer="false"
            class="film-pagination"
            @change="changePage"
          />
        </div>
      </section>
    </div>
    <Modal
      :open="!!selected"
      :footer="null"
      width="1080px"
      centered
      destroy-on-close
      wrap-class-name="studio-preview"
      @cancel="selected = undefined"
    >
      <div v-if="selected" class="studio-preview__body">
        <div class="studio-preview__stage">
          <video :src="selected.videoUrl" controls autoplay playsinline />
          <div class="studio-preview__bar media-actions">
            <button
              class="media-action"
              aria-label="下载"
              title="下载"
              type="button"
              :disabled="!!action"
              @click="download(selected)"
            >
              <DownloadOutlined />下载
            </button>
          </div>
        </div>
        <StudioPromptDetails :work="selected" />
      </div>
    </Modal>
  </PageContainer>
</template>
<script setup lang="ts">
import { cosThumbnail } from '@/lib/image-assets'
import { marketCodeOptions, languageCodeOptions } from '@/constants/creation-options'
import ResultPagination from '@/components/ui/ResultPagination.vue'
import StudioPromptDetails from '@/components/studio/StudioPromptDetails.vue'
import '@/pages/product-video/video.scss'
import { useAuth } from '@/composables/useAuth'
import { computed, onBeforeMount, onBeforeUnmount, onMounted, onUnmounted, ref, watch } from 'vue'
import { suppressMediaReferrer } from '@/lib/media-referrer'
import {
  Button,
  Input,
  Slider,
  Radio,
  Modal,
  Popconfirm,
  Select,
  Spin,
  message,
} from 'ant-design-vue'
import {
  DownloadOutlined,
  DeleteOutlined,
  PlayCircleOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons-vue'
import PageContainer from '@/components/ui/PageContainer.vue'
import ImageUpload from '@/components/UploadFile/src/ImageUpload.vue'
import AiWriteButton from '@/components/AiWriteButton.vue'
import { useToast } from '@/composables/useToast'
import { downloadStudioFile, loadStudioModels, type CommonAiModelItem } from '@/service/api/studio'
import ModelImagePanel from '@/components/creation/ModelImagePanel.vue'
import { formatModelPoints } from '@/lib/modelPricing'
import { modelQuote, useModelPoints } from '@/composables/useModelPoints'
import { createFilm, deleteFilm, getConfig, listFilms, taskKey } from './api'
import { aiWriteSellingPoints } from '@/service/api/shop-image-group'
import type { FilmConfig, FilmTask, FilmRequest } from './api'
let restoreReferrer: (() => void) | undefined
onBeforeMount(() => {
  restoreReferrer = suppressMediaReferrer(document)
})
onUnmounted(() => {
  restoreReferrer?.()
})
const { isLoggedIn, openLogin, sessionVersion } = useAuth()

const failedExamples = ref(new Set<string>())
const exampleVideos = [
  'https://xiuxiu-pro-pre-new.meitudata.com/viral_video_storage/result/62fcdaafb7c65553830a7f3b514c8dce.mp4',
  'https://storage.pixpix.media/pixpix/frontend/images/tools/seller-video-short-drama.mp4',
  'https://xiuxiu-pro-new.meitudata.com/poster/4357dfb92b5f04b870d26fc4f086ba79.mp4',
  'https://xiuxiu-pro-new.meitudata.com/poster/daa27f37d9530e1f9c9dab5f5369242b.mp4',
  'https://xiuxiu-pro-new.meitudata.com/poster/fa07801d6c0fa1a2f74be86f56e6f632.mp4',
  'https://static.pixpix.media/pixpix/2026/11/26/f9048ebdb421463b818ea9d7b8603b63.mp4',
  'https://static.pixpix.media/pixpix/2026/11/24/dc55bdef1a2b4ff2a3c773d13f5b526b.mp4',
  'https://xiuxiu-pro-new.meitudata.com/poster/44fcf855f7865c11a54b81902a92be31.mp4',
]
const activeExamples = new WeakSet<HTMLVideoElement>()
function seekExample(event: Event) {
  const video = event.currentTarget as HTMLVideoElement
  if (!activeExamples.has(video) && video.readyState >= 1 && video.currentTime === 0) {
    video.currentTime = 0.1
  }
}
function playExample(event: Event) {
  const video = event.currentTarget as HTMLVideoElement
  activeExamples.add(video)
  video.play().catch(() => {})
}
function pauseExample(event: Event) {
  const video = event.currentTarget as HTMLVideoElement
  activeExamples.delete(video)
  video.pause()
  if (video.readyState >= 1) video.currentTime = 0.1
}
const { addToast } = useToast()
const config = ref<FilmConfig>(),
  // ponytail: mock 商品图，联调完删除
  images = ref<string[]>([
    // 'https://img.alicdn.com/imgextra/i4/2223370925651/O1CN01dBHdUSusRcG1EXNA_!!2223370925651.jpg_.webp',
  ]),
  modelId = ref<number>()
const title = ref(''),
  facts = ref(''),
  error = ref(''),
  ratio = ref('9:16'),
  resolution = ref('720p'),
  duration = ref(15)
const market = ref('china'),
  language = ref('zh'),
  selectedType = ref(''),
  selectedTypes = computed(() => (selectedType.value ? [selectedType.value] : []))
const uploading = ref(false)
const analyzing = ref(false),
  submitting = ref(false),
  loading = ref(true),
  action = ref('')
const submittedTitle = ref('')
const resultsPanel = ref<HTMLElement>()
const modelDescription = ref('')
const modelImages = ref<string[]>([]),
  imageModels = ref<CommonAiModelItem[]>([]),
  imageModelsLoading = ref(true),
  modelBusy = ref(false),
  modelLoadError = ref('')
const busy = computed(() => analyzing.value || submitting.value || modelBusy.value)
const tasks = ref<FilmTask[]>([]),
  selected = ref<FilmTask>(),
  page = ref(1),
  total = ref(0)
let disposed = false,
  timer: ReturnType<typeof setTimeout> | undefined,
  pageSeq = 0
const fallbackTypes: Record<string, string> = {
  ugc: 'UGC种草',
  drama: '带货短剧',
  demo: '产品演示',
  presenter: '产品口播',
  tvc: 'TVC广告',
  problem: '痛点解决',
  unboxing: '开箱种草',
  reaction: '反应展示',
}
function filmType(task: FilmTask) {
  const type = Object.keys(fallbackTypes).find(
    (key) =>
      task.creationLabel === key ||
      task.creationLabel === fallbackTypes[key] ||
      task.creationTitle?.endsWith(` · ${fallbackTypes[key]}`)
  )
  return type ? fallbackTypes[type] : task.creationLabel || '商品短片'
}
const options = (map: Record<string, string>) =>
  Object.entries(map).map(([value, label]) => ({ value, label }))
const typeOptions = computed(() => options(config.value?.videoTypes || fallbackTypes))
const marketOptions = marketCodeOptions
const languageOptions = languageCodeOptions

const lastSubmission = ref<{ payload: string; key: string }>()
function requestFor(): Omit<FilmRequest, 'submitKey'> {
  return {
    title: title.value.trim() || '商品短片',
    facts: facts.value.trim(),
    imageUrls: [...images.value],
    modelImageUrl: modelImages.value[0],
    modelDescription: modelDescription.value,
    modelId: modelId.value || 0,
    ratio: ratio.value,
    resolution: resolution.value,
    duration: duration.value,
    videoType: selectedType.value,
    market: market.value,
    language: language.value,
  }
}
const currentModel = computed(() =>
  config.value?.models.find((model) => model.id === modelId.value)
)
const modelOptions = computed(() =>
  (config.value?.models || []).map((model) => ({
    label: `${model.name || model.model}${
      model.disabledReason ? `（${model.disabledReason}）` : ''
    }`,
    value: model.id,
    disabled: model.disabled,
  }))
)
const ratioOptions = computed(() =>
  (currentModel.value?.ratio || []).map((value) => ({ label: value, value }))
)
const resolutionOptions = computed(() =>
  (currentModel.value?.resolution || []).map((value) => ({ label: value, value }))
)
const minDuration = computed(() => Math.max(4, currentModel.value?.pricing?.minDuration || 4))
const maxDuration = computed(() => Math.min(30, currentModel.value?.pricing?.maxDuration || 15))
const points = useModelPoints(() =>
  modelQuote(currentModel.value, {
    videoTool: 'product-film',
    resolution: resolution.value,
    ratio: ratio.value,
    duration: duration.value,
    imageCount: images.value.length + modelImages.value.length,
    generateAudio: true,
  })
)
const pointsText = computed(() => {
  if (loading.value) return '正在加载'
  if (!selectedType.value) return '请选择视频类型'
  return formatModelPoints(points.value)
})
const referenceError = computed(() => {
  const limit = Number(
    currentModel.value?.mediaLimits?.platformMaxImages ??
      currentModel.value?.mediaLimits?.maxImages ??
      0
  )
  if (images.value.length > 3) return '商品图最多上传3张'
  if (currentModel.value && images.value.length + modelImages.value.length > limit)
    return `当前模型最多支持${limit}张参考图（含模特），请减少图片或更换模型`
  return ''
})
const validationError = computed(() => {
  if (loading.value) return '正在加载模型配置'
  if (!config.value?.aiReady) return '脚本规划服务暂不可用'
  if (!images.value.length) return '请上传至少1张商品图'
  if (referenceError.value) return referenceError.value
  if (!facts.value.trim()) return '请填写商品卖点与要求，或使用 AI 帮写'
  if (facts.value.length > 1500) return '商品卖点与要求不超过1500字'
  if (!selectedType.value || !typeOptions.value.some((item) => item.value === selectedType.value))
    return '请选择视频类型'
  if (!currentModel.value || currentModel.value.disabled || points.value == null)
    return '请选择已配置价格的可用视频模型'
  if (
    !marketOptions.some((item) => item.value === market.value) ||
    !languageOptions.some((item) => item.value === language.value)
  )
    return '请选择市场地区和语言'
  if (!ratioOptions.value.some((item) => item.value === ratio.value))
    return '请选择当前模型支持的视频比例'
  if (!resolutionOptions.value.some((item) => item.value === resolution.value))
    return '请选择当前模型支持的分辨率'
  if (
    !Number.isInteger(duration.value) ||
    duration.value < minDuration.value ||
    duration.value > maxDuration.value
  )
    return '请选择当前模型支持的时长'
  if (modelDescription.value.length > 500) return '模特形象描述不超过500字'
  return ''
})
function taskProgress(_task: FilmTask) {
  return '进行中'
}
const isPending = (task: FilmTask) => [0, 10, 11, 12].includes(task.status)
const explain = (e: unknown) => (e instanceof Error ? e.message : '操作失败，请重试')
watch(modelId, () => {
  if (!ratioOptions.value.some((option) => option.value === ratio.value))
    ratio.value = ratioOptions.value[0]?.value || ''
  if (!resolutionOptions.value.some((option) => option.value === resolution.value))
    resolution.value = resolutionOptions.value[0]?.value || ''
  duration.value = Math.max(minDuration.value, Math.min(maxDuration.value, duration.value))
})
async function analyze() {
  if (busy.value || uploading.value || !images.value.length) return
  analyzing.value = true
  error.value = ''
  const snapshot = JSON.stringify([images.value, facts.value])
  try {
    const text = await aiWriteSellingPoints([...images.value], 'product-film')
    if (!disposed && snapshot === JSON.stringify([images.value, facts.value])) {
      facts.value = text.slice(0, 1500)
      if (text.length > 1500) message.warning('AI 内容超过1500字，已截取，请核对后提交')
      addToast('AI 帮写完成', 'success')
    }
  } catch (e: unknown) {
    if (!disposed) {
      error.value = explain(e)
      addToast(e instanceof Error ? e.message : 'AI 帮写失败', 'error')
    }
  } finally {
    analyzing.value = false
  }
}
const historyFailed = ref(false)
const configFailed = ref(false)
async function refresh() {
  historyFailed.value = false
  const seq = ++pageSeq
  if (timer) clearTimeout(timer)
  if (!isLoggedIn.value) { tasks.value = []; total.value = 0; selected.value = undefined; return }
  try {
    const result = await listFilms(page.value)
    if (!disposed && seq === pageSeq) {
      tasks.value = result.list
      total.value = result.total
    }
  } catch {
    if (!disposed && seq === pageSeq) historyFailed.value = true
  } finally {
    if (seq === pageSeq && !disposed && tasks.value.some(isPending))
      timer = setTimeout(refresh, 5000)
  }
}
function changePage(value: number) {
  page.value = value
  void refresh()
}
async function submit() {
  if (!isLoggedIn.value) { openLogin(); return }
  if (busy.value || uploading.value) return
  if (validationError.value) {
    error.value = ''
    return
  }
  const body = requestFor()
  const payload = JSON.stringify(body)
  if (!lastSubmission.value || lastSubmission.value.payload !== payload)
    lastSubmission.value = { payload, key: crypto.randomUUID() }
  submitting.value = true
  submittedTitle.value = body.title || ''
  resultsPanel.value?.scrollTo(0, 0)
  error.value = ''
  try {
    const receipt = await createFilm({ ...body, submitKey: lastSubmission.value.key })
    if (!disposed)
      tasks.value = [
        {
          ...receipt,
          status: 10,
          stage: 'QUEUED',
          creationTitle: body.title,
          creationLabel: fallbackTypes[body.videoType],
          duration: body.duration,
        },
        ...tasks.value.filter((task) => taskKey(task) !== taskKey(receipt)),
      ]
    lastSubmission.value = undefined
    message.success('任务已创建，后台正在处理')
  } catch (e: unknown) {
    error.value = `${explain(e)}；重试将复用本次请求键，避免重复提交。`
  } finally {
    submitting.value = false
    if (!disposed) {
      page.value = 1
      await refresh()
    }
  }
}

async function download(task: FilmTask) {
  if (action.value || !task.videoUrl) return
  action.value = `download-${taskKey(task)}`
  try {
    await downloadStudioFile(task.videoUrl, `商品短片-${task.taskId}.mp4`)
  } catch (e: unknown) {
    error.value = explain(e)
  } finally {
    action.value = ''
  }
}
function paintThumb(event: Event) {
  const video = event.target
  if (!(video instanceof HTMLVideoElement) || video.currentTime > 0) return
  try {
    video.currentTime = 0.1
  } catch {
    /* 点击后仍可打开播放器。 */
  }
}
async function remove(task: FilmTask) {
  try {
    await deleteFilm(task)
    if (selected.value && taskKey(selected.value) === taskKey(task)) selected.value = undefined
    await refresh()
  } catch (e: unknown) {
    error.value = explain(e)
  }
}
watch([isLoggedIn, sessionVersion], () => {
  pageSeq++
  clearTimeout(timer)
  tasks.value = []
  total.value = 0
  selected.value = undefined
  images.value = []
  modelImages.value = []
  title.value = ''
  facts.value = ''
  error.value = ''
  page.value = 1
  void loadFilmConfig()
})
onMounted(() => {
  void loadStudioModels('image')
    .then((models) => {
      if (!disposed) imageModels.value = models
    })
    .catch((e: unknown) => {
      if (!disposed) modelLoadError.value = explain(e)
    })
    .finally(() => {
      imageModelsLoading.value = false
    })
})
let configSeq = 0
async function loadFilmConfig() {
  configFailed.value = false
  const seq = ++configSeq
  void refresh()
  if (!isLoggedIn.value) { loading.value = false; config.value = undefined; return }
  loading.value = true
  try {
    const result = await getConfig()
    if (disposed || seq !== configSeq || !isLoggedIn.value) return
    config.value = result
    modelId.value =
      config.value.models.find((model) => model.model === 'seedance-2-5-flash' && !model.disabled)
        ?.id || config.value.models.find((model) => !model.disabled)?.id
  } catch {
    if (!disposed && seq === configSeq) configFailed.value = true
  } finally {
    if (seq === configSeq) loading.value = false
  }
}
onMounted(loadFilmConfig)
onBeforeUnmount(() => {
  disposed = true
  ++pageSeq
  if (timer) clearTimeout(timer)
})
</script>
<style scoped lang="scss">
.film-editor-scroll {
  padding: 0 26px 24px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.film-results {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: var(--creation-pane-padding);
  > header {
    flex-shrink: 0;
  }
}
.film-results-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.film-section :deep(.image-upload__grid) {
  max-height: 220px;
  overflow-y: auto;
}
.film-example video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.film-example__error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 8px;
  text-align: center;
  color: var(--color-ink-secondary);
  font-size: 12px;
  button {
    min-height: 36px;
    padding: 6px 14px;
    border: 1px solid var(--color-border-whisper);
    border-radius: 8px;
    background: var(--color-surface-0);
    color: var(--color-ink-primary);
    cursor: pointer;
  }
}
@media (max-width: 960px), (max-height: 600px) {
  .film-editor-scroll,
  .film-results-scroll {
    overflow: visible;
    flex: auto;
  }
  .film-submit {
    position: sticky;
    bottom: 0;
    z-index: 2;
  }
}
.film-types {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  width: 100%;
}
.film-type {
  display: flex;
  align-items: center;
  margin: 0;
  padding: 14px 10px;
  min-height: 48px;
  border: 1px solid var(--color-border-whisper);
  border-radius: 12px;
  cursor: pointer;
  background: var(--color-surface-0);
}
.film-type:focus-within {
  outline: 2px solid var(--color-workbench-blue);
  outline-offset: 2px;
}
.film-type--selected {
  border-color: var(--color-ink-primary);
  background: var(--color-surface-2);
}
.film-control {
  width: 100%;
}
.film-settings {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 0;
  label {
    display: grid;
    gap: 8px;
  }
}
.film-parameters {
  margin-top: 20px;
}
.film-control:deep(.ant-slider-rail) {
  background: var(--color-surface-2);
}
.film-control:deep(.ant-slider-track) {
  background: var(--color-ink-tertiary);
}
.film-control:deep(.ant-slider-handle::after) {
  box-shadow: 0 0 0 2px var(--color-ink-tertiary);
}
.film-control:deep(.ant-slider-handle:focus-visible::after) {
  box-shadow: 0 0 0 3px var(--color-workbench-blue);
}
.film-pagination {
  margin-top: 24px;
  text-align: center;
}
.film-task-info footer > div {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.film-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 28px;
  h1 {
    font-size: clamp(26px, 3vw, 36px);
    margin: 8px 0;
  }
  p,
  span {
    color: var(--color-ink-secondary);
  }
}
.film-required {
  color: var(--color-danger);
  white-space: nowrap;
}
.film-layout {
  display: grid;
  grid-template-columns: var(--layout-form-width) minmax(0, 1fr);
  height: 100%;
  min-height: 0;
  padding: 0;
  gap: 0;
  width: 100%;
  color: var(--color-ink-primary);
}
.film-editor {
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  background: var(--color-surface-0);
  border: 0;
  border-radius: 0;
  overflow: hidden;
}
.film-section {
  padding: 16px 0;
  label {
    font-size: 12px;
    font-weight: 400;
    color: var(--color-ink-secondary);
  }
  > label {
    display: block;
    margin: 12px 0 6px;
  }
  h2 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 14px;
    font-weight: 650;
    margin: 0 0 10px;
  }
}
:deep(textarea#film-facts) {
  height: 140px;
  min-height: 140px;
}
.film-section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  h2 {
    margin: 0;
    font-size: 14px;
  }
}
.film-muted {
  color: var(--color-ink-secondary);
  font-size: 12px;
  line-height: 1.7;
}
.film-submit {
  flex-shrink: 0;
  border-top: 0;
  background: var(--color-surface-0);
  padding: 12px 16px;
  display: grid;
  gap: 8px;
  text-align: center;
  :deep(.ant-btn) {
    height: auto;
    min-height: 44px;
    white-space: normal;
  }
  span {
    color: var(--color-ink-secondary);
    font-size: 11px;
  }
}
.film-results-scroll--examples {
  display: grid;
  place-items: center;
  align-content: start;
  container-type: inline-size;
}
.film-examples {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
  width: min(100%, 1400px);
  padding: 16px;
  border-radius: 24px;
  background: var(--color-surface-1);
}
.film-example {
  position: relative;
  overflow: hidden;
  display: block;
  width: 100%;
  min-width: 0;
  height: auto;
  aspect-ratio: 9 / 16;
  object-fit: cover;
  border-radius: 12px;
  background: var(--color-surface-1);
  outline-offset: 3px;
}
@media (max-width: 960px), (max-height: 600px) {
  .film-results-scroll--examples {
    container-type: normal;
  }
  .film-examples {
    width: 100%;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  }
}
.film-task-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
}
.film-task {
  min-width: 0;
  border: 1px solid var(--color-border-whisper);
  border-radius: 18px;
  background: var(--color-surface-0);
  overflow: hidden;
}
.film-cover {
  display: grid;
  place-items: center;
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  border: 0;
  background: var(--color-surface-2);
  cursor: pointer;
  video {
    width: 100%;
    height: 100%;
    max-height: 320px;
    object-fit: contain;
  }
  .studio__duration-badge {
    position: absolute;
    right: 8px;
    bottom: 8px;
    padding: 3px 8px;
    border-radius: 8px;
    background: var(--color-media-backdrop);
    color: var(--color-on-media);
    font-size: 12px;
  }
  > .anticon {
    position: absolute;
    font-size: 46px;
    color: var(--color-on-media);
    background: var(--color-media-backdrop);
    border-radius: 50%;
  }
  &:focus-visible {
    outline: 2px solid var(--color-workbench-blue);
    outline-offset: -4px;
  }
}
.film-type-label {
  position: absolute;
  inset: 10px auto auto 10px;
  max-width: calc(100% - 20px);
  color: var(--color-on-media);
  text-align: left;
  pointer-events: none;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
}
.film-processing {
  box-sizing: border-box;
  width: 100%;
  aspect-ratio: 4 / 3;
  min-height: 200px;
  height: 100%;
  display: grid;
  justify-items: center;
  align-content: center;
  padding: 24px;
  gap: 16px;
  background: var(--color-surface-2);
  text-align: center;
  p {
    margin: 0;
    color: var(--color-ink-secondary);
    font-size: 13px;
    line-height: 1.7;
  }
}
.film-task-info {
  padding: 10px;
  h3 {
    margin: 0 0 6px;
    font-size: 16px;
    overflow-wrap: anywhere;
  }
  > span {
    color: var(--color-ink-secondary);
    font-size: 12px;
  }
  footer {
    display: flex;
    justify-content: space-between;
    margin-top: 0;
  }
}
.film-player {
  display: block;
  width: 100%;
  max-height: 70vh;
}
@media (max-width: 960px), (max-height: 600px) {
  .film-layout {
    height: auto;
    grid-template-columns: 1fr;
    gap: 24px;
  }
  .film-heading {
    align-items: start;
    flex-direction: column;
    gap: 10px;
  }
}
</style>
