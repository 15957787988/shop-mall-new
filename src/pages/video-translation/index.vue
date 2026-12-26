<template>
  <PageContainer flush>
    <div class="translation">
      <form class="translation__form" @submit.prevent="submit">
        <fieldset class="translation__fields" :disabled="submitting || !!pending">
          <legend class="sr-only">视频翻译设置</legend>
          <section>
            <h2>上传视频</h2>
            <div v-if="videoUrl" class="translation__source">
              <video
                :src="videoUrl"
                controls
                preload="metadata"
                @loadedmetadata="readDuration"
                @error="seconds = 0; mediaError = '视频无法播放，请重新上传或选择其他素材'"
              />
              <Button
                v-if="!submitting && !pending"
                class="translation__source-remove"
                type="text"
                shape="circle"
                aria-label="删除视频并重新选择"
                title="删除视频并重新选择"
                @click="clearVideo"
              ><CloseOutlined /></Button>
            </div>
            <UploadFile
              v-show="!videoUrl"
              :model-value="videoUrl"
              class="translation__upload-control"
              custom-trigger
              :is-show-tip="false"
              drag
              :limit="1"
              :file-size="voiceLimits.maxMB"
              :file-type="['mp4']"
              accept="video/mp4,.mp4"
              :disabled="uploading || submitting || !!pending"
              :before-upload-hook="validateSourceFile"
              @uploading-change="uploading = $event"
              @update:model-value="selectSource"
            >
              <div class="translation__upload">
                <span class="translation__plus"><PlusOutlined /></span>
                <strong>{{ uploading ? '正在上传视频…' : '点击上传或拖拽视频' }}</strong>
                <small>MP4 · 小于 {{ voiceLimits.maxMB }} MB · 不超过 {{ voiceLimits.maxSeconds / 60 }} 分钟</small>
              </div>
            </UploadFile>
            <p v-if="mediaError" class="translation__error" role="alert">{{ mediaError }}</p>
          </section>
          <section>
            <label for="translate-mode">翻译方式</label>
            <Select
              id="translate-mode"
              v-model:value="mode"
              class="translation__select"
              :disabled="submitting || !!pending"
              :options="[
                { value: 'both', label: '字幕＋语音翻译' },
                { value: 'subtitle', label: '字幕翻译' },
              ]"
            />
          </section>
          <section>
            <h2>语言设置</h2>
            <div class="translation__languages">
              <Select
                v-model:value="sourceLanguage"
                class="translation__select"
                aria-label="原视频语言"
                :disabled="submitting || !!pending"
                :options="[
                  { value: 'zh', label: '中文' },
                  { value: 'en', label: '英语' },
                ]"
              />
              <ArrowRightOutlined />
              <Select
                v-model:value="targetLanguage"
                class="translation__select"
                aria-label="目标语言"
                :disabled="submitting || !!pending"
                :options="targetLanguageOptions"
              />
            </div>
          </section>
          <section>
            <label for="translate-recognition">字幕识别来源</label>
            <Select
              id="translate-recognition"
              v-model:value="recognition"
              class="translation__select"
              :disabled="submitting || !!pending"
              :options="[
                { value: 'ASR', label: '识别视频人声（ASR）' },
                { value: 'OCR', label: '识别画面字幕（OCR）' },
              ]"
            />
          </section>
          <section>
            <label for="translate-font-size">字幕字号</label>
            <Select
              id="translate-font-size"
              v-model:value="fontSize"
              class="translation__select"
              :disabled="submitting || !!pending"
              :options="
                Array.from({ length: 21 }, (_, i) => ({ value: i + 16, label: String(i + 16) }))
              "
            />
          </section>
        </fieldset>
        <footer class="translation__footer">
          <button v-if="isLoggedIn && configFailed" type="button" @click="loadTranslationConfig">重新加载翻译配置</button>
          <p v-if="isLoggedIn && error" class="translation__error" role="alert">{{ error }}</p>
          <p v-if="isLoggedIn && !config?.ready" role="status">{{ config?.message || '正在读取服务配置…' }}</p>
          <Button
            block
            type="primary"
            size="large"
            html-type="submit"
            :loading="submitting"
            :disabled="
              !isLoggedIn || !config?.ready ||
              uploading ||
              (!pending &&
                (!videoUrl || seconds <= 0 || seconds > voiceLimits.maxSeconds || sourceLanguage === targetLanguage))
            "
            >{{ pending ? '核对并继续原请求' : '开始翻译' }}<template v-if="!pending && estimatedPoints !== undefined">（{{ estimatedPoints }} 积分）</template></Button
          >
          <small v-if="isLoggedIn"
            >{{ estimate }}<template v-if="seconds"> · {{ seconds.toFixed(1) }} 秒</template></small
          >
        </footer>
      </form>
      <section
        class="translation__results"
        :class="{ 'translation__results--guest': !isLoggedIn }"
        aria-label="视频翻译结果"
      >
        <div v-if="!tasks.length" class="translation__intro">
          <h1>{{ publicPages[translationPath].heading }}</h1>
          <p>{{ publicPages[translationPath].description }}</p>
          <div class="translation__examples">
            <article v-for="item in examples" :key="item.code">
              <video
                :src="item.url"
                :aria-label="item.name + '示例视频'"
                controls
                playsinline
                preload="metadata"
                @loadedmetadata="paintThumb"
                @play="pauseOtherExamples"
              />
              <strong>{{ item.name }}</strong>
            </article>
          </div>
          <TranslationGuide :path="translationPath" />
        </div>
        <template v-else>
          <div class="translation__grid">
            <article
              v-for="task in pagedTasks"
              :key="task.id"
              class="translation__task"
              :aria-label="`${languages[task.settings.sourceLanguage]}翻译为${
                languages[task.settings.targetLanguage]
              }`"
            >
              <button
                v-if="task.resultUrl"
                type="button"
                class="translation__cover"
                aria-label="播放翻译视频"
                @click="selected = task"
              >
                <video
                  :src="task.resultUrl"
                  muted
                  playsinline
                  preload="metadata"
                  @loadedmetadata="paintThumb"
                />
                <PlayCircleOutlined />
              <span v-if="task.seconds" class="translation__duration"
                >{{ Number(task.seconds).toFixed(1).replace(/\.0$/, '') }}s</span
              >
              </button>
              <div v-else class="translation__progress" role="status">
                <LoadingOutlined
                  v-if="!['FAILED', 'REVIEW'].includes(task.state)"
                /><TranslationOutlined v-else />
                <strong>{{ stateName(task.state) }}</strong>
                <p>{{ task.error || '翻译正在后台处理，可稍后回来查看' }}</p>
              </div>
              <footer class="translation__actions media-actions">
                <Button
                  v-if="task.resultUrl"
                  class="media-action"
                  type="text"
                  title="下载"
                  aria-label="下载翻译视频"
                  :loading="action === `download-${task.id}`"
                  :disabled="!!action"
                  @click="download(task)"
                  ><DownloadOutlined
                /></Button>
                <Popconfirm
                  v-if="['SUCCESS', 'FAILED', 'REVIEW'].includes(task.state)"
                  title="删除这条翻译记录？"
                  @confirm="remove(task)"
                >
                  <Button
                    class="media-action media-action--danger"
                    type="text"
                    title="删除"
                    aria-label="删除翻译记录"
                    :disabled="!!action"
                    ><DeleteOutlined
                  /></Button>
                </Popconfirm>
              </footer>
            </article>
          </div>
          <ResultPagination
            v-model:page-size="pageSize"
            :current="page"
            :total="tasks.length"
            :page-size="pageSize"
            @change="page = $event"
          />
        </template>
        <p v-if="listError" class="translation__error" role="status">{{ listError }}
          <button v-if="tasksFailed" type="button" @click="tick">重新加载任务</button>
        </p>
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
      <div v-if="selected" class="studio-preview__body translation__preview">
        <div class="studio-preview__stage">
          <video :src="selected.resultUrl" controls autoplay playsinline />
        </div>
      </div>
    </Modal>
  </PageContainer>
</template>
<script setup lang="ts">
import { estimateMilliPoints, voiceExamples as examples, voiceLanguages, voiceLimits } from '@/lib/translationMedia'
import { publicPages, translationPath } from '@/lib/sitePages'
import TranslationGuide from '@/components/tools/TranslationGuide.vue'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { Button, Select, Modal, Popconfirm } from 'ant-design-vue'
import {
  PlayCircleOutlined,
  DownloadOutlined,
  DeleteOutlined,
  ArrowRightOutlined,
  CloseOutlined,
  PlusOutlined,
  TranslationOutlined,
  LoadingOutlined,
} from '@ant-design/icons-vue'
import ResultPagination from '@/components/ui/ResultPagination.vue'
import { downloadStudioFile } from '@/service/api/studio'
import PageContainer from '@/components/ui/PageContainer.vue'
import { ApiError } from '@/types/api'
import { useAuth } from '@/composables/useAuth'
import UploadFile from '@/components/UploadFile/src/UploadFile.vue'
import {
  deleteTask,
  createTask,
  getConfig,
  getTasks,
  getTranslationBalance,
  type TranslationBalance,
  type TranslationRequest,
  type TranslationTask,
  type TranslationConfig,
} from './api'
const selected = ref<TranslationTask>(),
  action = ref(''),
  page = ref(1),
  pageSize = ref(15)
function paintThumb(event: Event) {
  const video = event.target as HTMLVideoElement
  if (video.duration > 0.1) video.currentTime = 0.1
}
async function download(task: TranslationTask) {
  if (!task.resultUrl || action.value) return
  action.value = `download-${task.id}`
  try {
    await downloadStudioFile(task.resultUrl, `视频翻译-${task.id}.mp4`)
  } catch {
    listError.value = '下载失败，请重试'
  } finally {
    action.value = ''
  }
}
async function remove(task: TranslationTask) {
  if (action.value) return
  action.value = `delete-${task.id}`
  try {
    await deleteTask(task.id)
    tasks.value = tasks.value.filter((item) => item.id !== task.id)
  } catch {
    listError.value = '删除失败，任务可能仍在处理中，请刷新后重试'
  } finally {
    action.value = ''
  }
}
const { isLoggedIn, userInfo, openLogin, sessionVersion } = useAuth()
const videoUrl = ref(''),
  sourceLanguage = ref('zh'),
  targetLanguage = ref('en'),
  mode = ref('both'),
  recognition = ref('ASR'),
  fontSize = ref(30)
const seconds = ref(0),
  uploading = ref(false),
  submitting = ref(false)
const error = ref(''),
  mediaError = ref(''),
  listError = ref(''),
  config = ref<TranslationConfig>(),
  tasks = ref<TranslationTask[]>([]),
  pending = ref<TranslationRequest>()
const pagedTasks = computed(() => tasks.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
watch(
  () => tasks.value.length,
  (count) => {
    page.value = Math.min(page.value, Math.max(1, Math.ceil(count / pageSize.value)))
  }
)
const languages = computed(() => config.value?.languages || voiceLanguages)
const targetLanguageOptions = computed(() =>
  Object.entries(languages.value).map(([value, label]) => ({
    value,
    label,
    disabled: value === sourceLanguage.value,
  }))
)
function pauseOtherExamples(event: Event) {
  const current = event.target as HTMLVideoElement
  current
    .closest('.translation__examples')
    ?.querySelectorAll('video')
    .forEach((video) => {
      if (video !== current) video.pause()
    })
}
const balance = ref<TranslationBalance>()
const estimatedPoints = computed(() => {
  const price = Number(config.value?.pointsPerSecond)
  if (price > 0 && seconds.value > 0) return estimateMilliPoints(seconds.value, price) / 1000
})
const estimate = computed(() => {
  if (!config.value?.ready) return '服务启用后显示预估积分'
  const perSecond = Number(config.value.pointsPerSecond)
  const price = perSecond + ' ' + config.value.priceUnit
  const available = balance.value ? ' · 可用 ' + balance.value.translationAvailablePoints + ' 积分' : ''
  return price + ' · 仅限通用积分' + available + ' · 按实际输出时长结算'
})
watch(sourceLanguage, (value) => {
  if (targetLanguage.value === value) targetLanguage.value = value === 'en' ? 'zh' : 'en'
})
let disposed = false,
  listVersion = 0,
  timer: number | undefined
const storageKey = () => `video-translation:pending:${userInfo.value?.id}`
function validateSourceFile(file: File) {
  if (!/\.mp4$/i.test(file.name) || file.size >= voiceLimits.maxMB * 1024 ** 2 || !file.size) {
    mediaError.value = `请选择小于 ${voiceLimits.maxMB} MB 的 MP4 视频`
    return false
  }
  return true
}
function selectSource(value: string | string[]) {
  if (!isLoggedIn.value) { openLogin(); return }
  if (disposed || submitting.value || pending.value) return
  videoUrl.value = Array.isArray(value) ? value[0] || '' : value
  seconds.value = 0
  mediaError.value = ''
}
function clearVideo() {
  uploading.value = false
  videoUrl.value = ''
  seconds.value = 0
  mediaError.value = ''
}
function readDuration(event: Event) {
  const duration = (event.target as HTMLVideoElement).duration
  seconds.value = Number.isFinite(duration) ? duration : 0
  mediaError.value = duration > voiceLimits.maxSeconds ? `视频时长不能超过${voiceLimits.maxSeconds / 60}分钟` : ''
}
const tasksFailed = ref(false)
const configFailed = ref(false)
async function tick() {
  clearTimeout(timer)
  if (disposed || !isLoggedIn.value) return
  tasksFailed.value = false
  const current = ++listVersion
  const session = sessionVersion.value
  const valid = () => !disposed && isLoggedIn.value && current === listVersion && session === sessionVersion.value
  try {
    const [result, currentBalance] = await Promise.all([getTasks(), getTranslationBalance().catch(() => undefined)])
    if (!valid()) return
    balance.value = currentBalance
    tasks.value = result
    listError.value = ''
    if (pending.value && result.some(t => t.settings.submitKey === pending.value?.submitKey)) {
      localStorage.removeItem(storageKey())
      pending.value = undefined
    }
  } catch {
    if (!valid()) return
    tasksFailed.value = true
    listError.value = '任务列表读取失败'
  }
  if (tasks.value.some(t => !['SUCCESS', 'FAILED', 'REVIEW'].includes(t.state))) {
    timer = window.setTimeout(tick, 8000)
  }
}
async function submit() {
  if (submitting.value || uploading.value) return
  if (!pending.value && (!config.value?.ready || !videoUrl.value || seconds.value <= 0 || seconds.value > voiceLimits.maxSeconds || sourceLanguage.value === targetLanguage.value)) return
  if (!isLoggedIn.value) {
    openLogin()
    return
  }
  const owner = userInfo.value?.id
  const key = storageKey()
  error.value = ''
  try {
    if (!pending.value) {
      pending.value = {
        submitKey: crypto.randomUUID(),
        videoUrl: videoUrl.value,
        sourceLanguage: sourceLanguage.value,
        targetLanguage: targetLanguage.value,
        mode: mode.value,
        keepBackground: true,
        eraseSubtitle: true,
        recognition: recognition.value,
        fontSize: fontSize.value,
      }
      localStorage.setItem(key, JSON.stringify(pending.value))
    }
    submitting.value = true
    await createTask(pending.value)
    localStorage.removeItem(key)
    if (disposed || owner !== userInfo.value?.id) return
    pending.value = undefined
    await tick()
  } catch (e) {
    if (disposed || owner !== userInfo.value?.id) return
    error.value = e instanceof Error ? e.message : '提交结果暂未确认，请核对并继续原请求'
    if (e instanceof ApiError && [400, 403, 503].includes(e.code)) {
      localStorage.removeItem(key)
      pending.value = undefined
    }
  } finally {
    submitting.value = false
  }
}
function stateName(state: string) {
  return (
    (
      {
        NEW: '等待处理',
        IMPORTING: '正在导入',
        IMPORT_PENDING: '正在读取视频',
        READY: '准备翻译',
        SUBMITTING: '提交翻译',
        PROCESSING: '正在翻译',
        PAYMENT_PENDING: '待补足通用积分',
        SUCCESS: '翻译完成',
        FAILED: '翻译失败',
        REVIEW: '等待核对',
      } as Record<string, string>
    )[state] || '处理中'
  )
}
watch(
  [isLoggedIn, sessionVersion, () => userInfo.value?.id],
  () => {
    clearTimeout(timer)
    listVersion++
    listError.value = ''
    selected.value = undefined
    page.value = 1
    balance.value = undefined
    tasks.value = []
    pending.value = undefined
    videoUrl.value = ''
    seconds.value = 0
    try {
      const saved = localStorage.getItem(storageKey())
      if (isLoggedIn.value && saved) pending.value = JSON.parse(saved) as TranslationRequest
    } catch {
      error.value = '本地请求记录读取失败'
    }
    void tick()
  },
  { immediate: true }
)
async function loadTranslationConfig() {
  configFailed.value = false
  const session = sessionVersion.value
  if (!isLoggedIn.value) { config.value = undefined; return }
  try {
    const result = await getConfig()
    if (disposed || !isLoggedIn.value || session !== sessionVersion.value) return
    config.value = result
  } catch {
    if (!disposed && isLoggedIn.value && session === sessionVersion.value) configFailed.value = true
  }
}
watch([isLoggedIn, sessionVersion], () => { error.value = ''; void loadTranslationConfig() })
onMounted(() => { void loadTranslationConfig() })
onUnmounted(() => {
  disposed = true
  if (timer) clearTimeout(timer)
})
</script>
<style scoped lang="scss">
@use '@/assets/style/translation-form';

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.translation__source video {
  display: block;
  width: 100%;
  max-height: 230px;
  border-radius: var(--radius-panel);
  background: var(--color-media-backdrop);
}
.translation__source {
  position: relative;
}
.translation__source .translation__source-remove {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  place-items: center;
  width: 28px;
  min-width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  color: var(--color-on-media);
  background: var(--color-media-backdrop);
  &:hover,
  &:focus-visible {
    color: var(--color-on-media);
    background: var(--color-media-backdrop);
  }
}
.translation__toggle {
  display: flex !important;
  align-items: center;
  justify-content: space-between;
  padding: 14px 12px;
  border-radius: 10px;
  background: var(--color-surface-1);
  font-weight: 400 !important;
}
.translation__error {
  color: var(--color-danger) !important;
}
.translation__results {
  overflow: auto;
  padding: 32px;
  min-width: 0;
  header {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 16px;
    margin-bottom: 24px;
    h1 {
      font-size: 24px;
    }
    span {
      color: var(--color-ink-secondary);
      font-size: 13px;
    }
  }
}
.translation__intro {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  text-align: center;
  padding: 24px 0;
  h1 {
    font-size: clamp(28px, 3vw, 44px);
    margin: 12px 0;
  }
  > p {
    max-width: 38em;
    line-height: 1.75;
    color: var(--color-ink-secondary);
    margin: 8px 0 20px;
  }
}
.translation__intro-icon {
  color: var(--color-workbench-blue);
  font-size: 36px;
}
.translation__examples {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
  max-width: 680px;
  gap: 28px;
  margin: 12px 0 28px;
  article {
    min-width: 0;
    video {
      display: block;
      width: 100%;
      aspect-ratio: 3 / 4;
      object-fit: contain;
      border-radius: 24px;
      background: var(--color-media-backdrop);
    }
    strong {
      display: block;
      padding-top: 16px;
      font-size: 18px;
      font-weight: 600;
    }
  }
}
// 单视频预览占满共享预览容器，窄屏也不预留提示词侧栏空间。
.translation__preview > .studio-preview__stage {
  flex: 1 1 0;
}
.translation__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
}
.translation__task {
  position: relative;
  overflow: hidden;
  min-width: 0;
  border-radius: 16px;
  background: transparent;
}
.translation__cover {
  display: grid;
  position: relative;
  place-items: center;
  width: 100%;
  height: 320px;
  padding: 0;
  border: 0;
  background: var(--color-media-backdrop);
  cursor: pointer;
  video {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  > .anticon {
    position: absolute;
    font-size: 64px;
    color: var(--color-on-media);
  }
  &:focus-visible {
    outline: 2px solid var(--color-workbench-blue);
    outline-offset: -3px;
  }
}
.translation__duration {
  position: absolute;
  left: 8px;
  bottom: 8px;
  padding: 4px 8px;
  border-radius: 8px;
  color: var(--color-on-media);
  background: var(--color-media-backdrop);
  font-size: 12px;
}
.translation__actions {
  position: static;
  min-height: 44px;
  padding: 4px 0;
  background: transparent;
}
.translation__progress {
  height: 320px;
  box-sizing: border-box;
  color: var(--color-on-media);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  gap: 16px;
  text-align: center;
  > span {
    font-size: 28px;
  }
  p {
    color: var(--color-ink-secondary);
    font-size: 13px;
  }
}
@media (max-width: 1100px) {
  .translation__examples {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    max-width: 600px;
  }
}
@media (max-width: 960px) {
  .translation {
    height: auto;
    min-height: 100%;
    grid-template-columns: 1fr;
  }
  .translation__fields {
    overflow: visible;
  }
  .translation__results {
    padding: 24px 16px;
    overflow: visible;
  }
  .translation__form {
    border-right: 0;
  }
}
</style>
