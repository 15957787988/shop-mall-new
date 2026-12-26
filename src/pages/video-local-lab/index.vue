<template>
  <PageContainer flush>
    <section class="translation">
      <aside class="translation__form">
        <div class="translation__fields">
          <section>
            <h2>上传视频</h2>
            <div class="upload-modes" role="group" aria-label="视频上传模式">
              <button type="button" :class="{ active: uploadMode === 'single' }" :aria-pressed="uploadMode === 'single'" :disabled="busy || inputs.length > 1"
                @click="uploadMode = 'single'">单个视频</button>
              <button type="button" :class="{ active: uploadMode === 'batch' }" :aria-pressed="uploadMode === 'batch'" :disabled="busy"
                @click="uploadMode = 'batch'">批量上传</button>
            </div>
            <p class="upload-hint">{{ uploadMode === 'single' ? '上传 1 个视频' : '一次最多上传 ' + limits.maxBatch + ' 个视频，每个视频独立生成翻译任务' }}</p>
            <input ref="fileInput" class="upload-input" type="file" :accept="acceptedTypes.join(',')"
              :multiple="uploadMode === 'batch'" :disabled="!enabled || busy" @change="selectLocalFiles" />
            <div class="video-inputs" :class="{ 'video-inputs--single': uploadMode === 'single' }"
              @dragover.prevent @drop.prevent="dropFiles">
              <div v-for="(item,i) in inputs" :key="previewUrl(item)" class="video-input">
                <video :src="previewUrl(item)" :aria-label="item.name" :title="item.name" controls playsinline preload="metadata"
                  @loadedmetadata="rememberDuration(item, $event)" />
                <button type="button" class="video-input__remove" :disabled="busy" :aria-label="'移除 ' + item.name"
                  @click="removeInput(i)"><CloseOutlined /></button>
              </div>
              <button v-if="inputs.length < inputLimit" type="button" class="video-input-add"
                :disabled="!enabled || busy" aria-label="添加视频" @click="sourceOpen = true">
                <PlusOutlined />
              </button>
            </div>
            <p class="upload-limits">{{ format }} · 每个视频不超过 {{ maxDuration }}、{{ maxMB }} MB<br />
              长边 ≤ {{ limits.maxLongEdge }} 像素，短边 ≤ {{ limits.maxShortEdge }} 像素</p>
          </section>
          <section>
            <h2>语言设置</h2>
            <div class="translation__languages">
              <Select :value="sourceLanguage" @update:value="changeSourceLanguage" class="translation__select" aria-label="原视频语言"
                show-search option-filter-prop="label" :virtual="false" popup-class-name="lab-language-menu" :dropdown-match-select-width="240"
                :disabled="busy || !groups.length" placeholder="简体中文" :options="sourceOptions" />
              <ArrowRightOutlined />
              <Select v-model:value="targets" mode="multiple" placeholder="选择目标语言" class="translation__select" aria-label="目标语言"
                show-arrow show-search option-filter-prop="label" :virtual="false" popup-class-name="lab-language-menu" :dropdown-match-select-width="240"
                :disabled="busy || !groups.length" :options="targetGroups" />
            </div>
          </section>
        </div>
        <footer class="translation__footer">
          <Alert v-if="error" type="error" show-icon closable :message="error" @close="error = ''" />
          <Alert v-if="notice" type="info" show-icon :message="notice">
            <template v-if="configFailed" #action><Button type="link" @click="loadConfig">重新加载配置</Button></template>
          </Alert>
          <Button block type="primary" size="large" :disabled="!enabled || !inputs.length || !targets.length || busy"
            :loading="busy" @click="submit">{{ busy ? '正在提交' : '开始翻译' }}<template v-if="estimate !== undefined">（{{ estimate }} 积分）</template></Button>
          <small v-if="pointsPerSecond > 0" aria-live="polite">
            每种语言 {{ pointsPerSecond }} 积分/秒 · 仅限通用积分<br />
            <template v-if="available !== undefined">可用 {{ available }} 积分 · </template>
            按实际输出时长结算
          </small>
        </footer>
      </aside>
      <main
        class="translation__results scroll-area"
        :class="{ 'translation__results--guest': !isLoggedIn }"
        aria-label="视频翻译结果"
      >
        <Alert v-if="pollFailed" type="warning" message="任务列表读取失败">
          <template #action><Button type="link" @click="refresh()">刷新</Button></template>
        </Alert>
        <div v-if="items.length" class="translation__grid">
          <article v-for="row in pagedTasks" :key="row.job.id" class="translation__task" :title="row.name"
            :aria-label="row.name + ' · ' + label(row.source) + ' → ' + label(row.job.target)">
            <template v-if="row.job.state === 'SUCCESS' || (row.job.state !== 'FAILED' && row.job.hasPreview)">
              <ResultCover :job="row.job" :duration="row.job.duration" :language="label(row.job.target)"
                @play="openMedia(row)" />
            </template>
            <div v-else class="translation__progress" role="status">
              <LoadingOutlined v-if="processing(row.job)" />
              <TranslationOutlined v-else />
              <strong>{{ status(row.job) }}</strong>
              <span>{{ label(row.source) }} → {{ label(row.job.target) }}</span>
              <small :title="row.name">{{ row.name }}</small>
              <Button v-if="row.job.state === 'FAILED'" type="link" @click="inspectFailure(row)">查看失败原因</Button>
            </div>
            <footer class="translation__actions media-actions">
              <Button v-if="row.job.state === 'SUCCESS' || (row.job.state !== 'FAILED' && row.job.hasPreview)" class="media-action" type="text"
                title="下载" aria-label="下载翻译视频" :disabled="!!action" @click="openMedia(row, true)">
                <DownloadOutlined />
              </Button>
              <Popconfirm v-if="!processing(row.job)" title="从列表移除这条翻译记录？" @confirm="remove(row)">
                <Button type="text" class="media-action media-action--danger" title="移除" aria-label="移除翻译记录"
                  :disabled="!!action"><DeleteOutlined /></Button>
              </Popconfirm>
            </footer>
          </article>
        </div>
        <div v-else-if="!pollFailed" class="translation__intro">
          <h1>{{ publicPages[screenTextPath].heading }}</h1>
          <p>{{ publicPages[screenTextPath].description }}</p>
          <div class="translation__examples">
            <article v-for="item in examples" :key="item.code">
              <video
                :src="item.url"
                :aria-label="item.name + '示例视频'"
                controls
                playsinline
                preload="metadata"
                @play="pauseOtherExamples"
              />
              <strong>{{ item.name }}</strong>
            </article>
          </div>
          <TranslationGuide :path="screenTextPath" />
        </div>
        <ResultPagination v-model:page-size="pageSize" :current="page" :total="items.length" :page-size="pageSize" @change="page = $event" />
      </main>
      <Modal :open="!!selected" :footer="null" width="1080px" centered destroy-on-close wrap-class-name="studio-preview"
        @cancel="closeMedia">
        <div class="studio-preview__body translation__preview">
          <div class="studio-preview__stage">
            <video v-if="media" :src="media" controls autoplay playsinline />
            <Spin v-else />
          </div>
        </div>
      </Modal>
      <Modal :open="!!failure" title="翻译失败" :footer="null" @cancel="failure = undefined">
        <p>{{ failure?.job.error || '未获取到错误详情' }}</p>
        <p v-if="diagnosis">{{ diagnosis }}</p>
        <Button v-if="failure?.job.canDiagnose" :loading="diagnosing" @click="diagnose">只查失败原因（不重试）</Button>
      </Modal>
      <MediaSourceDialog v-model:open="sourceOpen" :kinds="['video']" :max-count="Math.max(1, inputLimit - inputs.length)"
        :upload-max-size="limits.maxBytes" @local="fileInput?.click()" @select="selectAssets" />
    </section>
  </PageContainer>
</template>
<script setup lang="ts">
import { estimateMilliPoints, screenDefaults, screenExamples as examples } from '@/lib/translationMedia'
import { publicPages, screenTextPath } from '@/lib/sitePages'
import TranslationGuide from '@/components/tools/TranslationGuide.vue'
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { Alert, Button, Modal, Popconfirm, Select, Spin } from 'ant-design-vue'
import { PlusOutlined, CloseOutlined, ArrowRightOutlined, DeleteOutlined, DownloadOutlined, LoadingOutlined, TranslationOutlined } from '@ant-design/icons-vue'
import PageContainer from '@/components/ui/PageContainer.vue'
import ResultPagination from '@/components/ui/ResultPagination.vue'
import MediaSourceDialog from '@/components/AssetLibrary/MediaSourceDialog.vue'
import type { LibraryAsset } from '@/components/AssetLibrary/api'
import { validateLibrarySelection } from '@/components/AssetLibrary/selection'
import { useAuth } from '@/composables/useAuth'
import { getTranslationBalance } from '../video-translation/api'
import ResultCover from './ResultCover.vue'
import { getTasks, diagnoseTask, removeTask, type Item, config, createTask, playbackUrl, getPreview, type LanguageGroup, type LabTask, type VideoLimits } from './api'

function pauseOtherExamples(event: Event) {
  const current = event.target as HTMLVideoElement
  current
    .closest('.translation__examples')
    ?.querySelectorAll('video')
    .forEach((video) => {
      if (video !== current) video.pause()
    })
}
const sourceLanguage = ref('zh')
const limits = ref<VideoLimits>({ ...screenDefaults })
const maxDuration = computed(() => {
  const seconds = limits.value.maxSeconds
  return seconds % 60 === 0 ? `${seconds / 60} 分钟` : `${seconds} 秒`
})
const format = computed(() => limits.value.extension.slice(1).toUpperCase())
const acceptedTypes = computed(() => [limits.value.extension, 'video/' + limits.value.extension.slice(1)])
const maxMB = computed(() => limits.value.maxBytes / 1024 ** 2)
const targets = ref(['en'])
// 与服务端 LabLanguages.GROUPS 保持一致，访客无需读取受保护的服务配置。
const defaults: LanguageGroup[] = [
  { label: '东亚', options: [
    { value: 'zh', label: '简体中文' },
    { value: 'zh-Hant', label: '繁体中文' },
    { value: 'ja', label: '日语' },
    { value: 'ko', label: '韩语' },
  ] },
  { label: '东南亚', options: [
    { value: 'th', label: '泰语' },
    { value: 'vi', label: '越南语' },
    { value: 'id', label: '印度尼西亚语' },
    { value: 'ms', label: '马来语' },
    { value: 'tl', label: '菲律宾语' },
  ] },
  { label: '欧美', options: [
    { value: 'en', label: '英语' },
    { value: 'fr', label: '法语' },
    { value: 'de', label: '德语' },
    { value: 'es', label: '西班牙语' },
    { value: 'pt', label: '葡萄牙语' },
    { value: 'it', label: '意大利语' },
    { value: 'nl', label: '荷兰语' },
  ] },
  { label: '东欧等', options: [
    { value: 'ru', label: '俄语' },
    { value: 'uk', label: '乌克兰语' },
    { value: 'pl', label: '波兰语' },
    { value: 'ro', label: '罗马尼亚语' },
    { value: 'hu', label: '匈牙利语' },
    { value: 'cs', label: '捷克语' },
    { value: 'hr', label: '克罗地亚语' },
    { value: 'el', label: '希腊语' },
  ] },
  { label: '北欧', options: [
    { value: 'sv', label: '瑞典语' },
    { value: 'da', label: '丹麦语' },
    { value: 'nb', label: '挪威语' },
    { value: 'fi', label: '芬兰语' },
  ] },
  { label: '其他', options: [
    { value: 'ar', label: '阿拉伯语' },
    { value: 'he', label: '希伯来语' },
    { value: 'tr', label: '土耳其语' },
    { value: 'hi', label: '印地语' },
  ] },
]
const groups = ref<LanguageGroup[]>(defaults)
const sourceOptions = ref([
  { value: 'zh', label: '简体中文' }, { value: 'en', label: '英语' },
  { value: 'es', label: '西班牙语' }, { value: 'pt', label: '葡萄牙语' },
  { value: 'id', label: '印度尼西亚语' }, { value: 'ja', label: '日语' },
  { value: 'ko', label: '韩语' }, { value: 'th', label: '泰语' },
])
const targetGroups = computed(() => groups.value.map(group => ({
  ...group,
  options: group.options.filter(item => item.value !== sourceLanguage.value),
})).filter(group => group.options.length))
function changeSourceLanguage(value: unknown) {
  if (typeof value !== 'string') return
  targets.value = targets.value.map(t => t === value ? sourceLanguage.value : t)
  sourceLanguage.value = value
}
const stages: Record<string, string> = {
  QUEUED: '排队中', RUNNING: '处理中', CLOUD_OCR: '识别画面文字', CLOUD_UPLOAD: '上传原视频',
  CLOUD_ERASE: '精细化擦除中', CLOUD_DOWNLOAD: '下载成片', LAYOUT: '字幕排版中', TRANSLATE: '翻译字幕中',
  COMPOSE: '字幕合成中', FAILED: '翻译失败', NO_TEXT: '未识别到可翻译文字', REVIEW_REQUIRED: '暂无成片', SUCCESS: '处理完成',
  PAYMENT_PENDING: '通用积分不足，充值后自动结算',
}
const { isLoggedIn, sessionVersion, userInfo } = useAuth()
const sourceOpen = ref(false)
const uploadMode = ref<'single' | 'batch'>('single')
const fileInput = ref<HTMLInputElement>()
const inputLimit = computed(() => uploadMode.value === 'single' ? 1 : limits.value.maxBatch)
const localPreviews = new Map<File, string>()
function previewUrl(item: File | LibraryAsset) {
  if ('source' in item) return item.url
  let url = localPreviews.get(item)
  if (!url) { url = URL.createObjectURL(item); localPreviews.set(item, url) }
  return url
}
function releasePreviews() {
  for (const item of durations.value.keys()) if (!inputs.value.includes(item)) durations.value.delete(item)
  for (const [file,url] of localPreviews) if (!inputs.value.includes(file)) {
    URL.revokeObjectURL(url)
    localPreviews.delete(file)
  }
}
function removeInput(index: number) {
  if (!busy.value) inputs.value.splice(index, 1)
}
function selectLocalFiles(event: Event) {
  const input = event.target as HTMLInputElement
  for (const file of Array.from(input.files || [])) selectFile(file)
  input.value = ''
}
function dropFiles(event: DragEvent) {
  for (const file of Array.from(event.dataTransfer?.files || [])) selectFile(file)
}
const enabled = ref(false), busy = ref(false), error = ref(''), notice = ref('')
const inputs = ref<(LibraryAsset | File)[]>([])
const pointsPerSecond = ref(0)
const available = ref<number>()
const durations = ref(new Map<LibraryAsset | File, number>())
function rememberDuration(item: LibraryAsset | File, event: Event) {
  const seconds = (event.target as HTMLVideoElement).duration
  if (inputs.value.includes(item) && Number.isFinite(seconds) && seconds > 0) durations.value.set(item, seconds)
}
const estimate = computed(() => {
  if (!pointsPerSecond.value || !inputs.value.length || !targets.value.length) return
  let total = 0
  for (const item of inputs.value) {
    const seconds = durations.value.get(item)
    if (!seconds) return
    total += estimateMilliPoints(seconds, pointsPerSecond.value)
  }
  return total * targets.value.length / 1000
})
watch(inputs, releasePreviews, { deep: true })
const items = ref<Item[]>([])
const page = ref(1), pageSize = ref(15)
const pagedTasks = computed(() => items.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const pollFailed = ref(false), action = ref(''), media = ref('')
const selected = ref<Item>(), failure = ref<Item>()
const diagnosing = ref(false), diagnosis = ref('')
function processing(job: LabTask) { return job.state === 'QUEUED' || job.state === 'RUNNING' || job.state === 'PAYMENT_PENDING' }
function status(job: LabTask) {
  if (job.state === 'FAILED') return stages.FAILED
  if (job.canContinueOverlay) return '旧任务未合成'
  return job.state === 'RUNNING' ? stages[job.stage || ''] || stages.RUNNING : stages[job.state]
}
function label(code: string) {
  return groups.value.flatMap(g => g.options).find(o => o.value === code)?.label || code
}
let timer: ReturnType<typeof setTimeout> | undefined
let version = 0, pollVersion = 0, balanceVersion = 0, mediaVersion = 0
function selectFile(file: File) {
  if (!enabled.value || busy.value || !isLoggedIn.value) return false
  if (inputs.value.length >= inputLimit.value) error.value = `当前模式最多上传 ${inputLimit.value} 个视频`
  else if (!file.name.toLowerCase().endsWith(limits.value.extension)) error.value = `仅支持 ${format.value} 视频`
  else if (!file.size || file.size > limits.value.maxBytes) error.value = `视频不能为空，单个文件不能超过 ${maxMB.value} MB`
  else { inputs.value.push(file); error.value = '' }
  return false
}
function selectAssets(assets: LibraryAsset[]) {
  if (!enabled.value || busy.value || !isLoggedIn.value) return
  try {
    const fresh = validateLibrarySelection(assets, inputs.value.filter((item): item is LibraryAsset => 'source' in item).map(item => item.url), inputLimit.value, acceptedTypes.value)
    if (inputs.value.length + fresh.length > inputLimit.value) throw Error(`当前模式最多上传 ${inputLimit.value} 个视频`)
    if (fresh.some(a => !a.id || a.kind !== 'video')) throw Error('请选择视频')
    if (fresh.some(a => a.fileSize != null && (Number(a.fileSize) <= 0 || Number(a.fileSize) > limits.value.maxBytes)))
      throw Error(`视频不能为空，单个文件不能超过 ${maxMB.value} MB`)
    inputs.value.push(...fresh)
    sourceOpen.value = false
    error.value = ''
  } catch (e) { error.value = e instanceof Error ? e.message : '素材选择失败' }
}
// 本地文件先读取元数据，浏览器不支持解码时和库内素材一样交给 Java 检查实际容器。
function checkLocalVideo(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    const url = URL.createObjectURL(file)
    const timeout = setTimeout(() => finish(), 10000)
    function finish(message?: string) {
      clearTimeout(timeout)
      video.onloadedmetadata = video.onerror = null
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
      if (message) reject(new Error(`「${file.name}」${message}`))
      else resolve()
    }
    video.preload = 'metadata'
    video.onerror = () => finish()
    video.onloadedmetadata = () => {
      const { maxSeconds, maxLongEdge, maxShortEdge } = limits.value
      const { duration, videoWidth: w, videoHeight: h } = video
      if (Number.isFinite(duration) && (duration <= 0 || duration > maxSeconds))
        finish(`时长必须大于 0 且不超过 ${maxDuration.value}`)
      else if (Math.max(w, h) > maxLongEdge || Math.min(w, h) > maxShortEdge)
        finish(`分辨率超限，长边不能超过 ${maxLongEdge}，短边不能超过 ${maxShortEdge} 像素`)
      else finish()
    }
    video.src = url
  })
}
function closeMedia() {
  mediaVersion++
  if (media.value.startsWith('blob:')) URL.revokeObjectURL(media.value)
  media.value = ''
  selected.value = undefined
}
async function openMedia(row: Item, download = false) {
  if (!isLoggedIn.value || action.value) return
  closeMedia()
  const current = mediaVersion
  if (!download) selected.value = row
  else action.value = row.job.id
  try {
    let url = playbackUrl(row.job)
    if (!url && row.job.playbackUrl) {
      const [fresh] = await getTasks([row.job.id])
      if (current !== mediaVersion) return
      if (fresh) row.job = fresh.job
      url = playbackUrl(row.job)
    }
    if (!download) {
      if (url) { media.value = url; return }
      const blob = await getPreview(row.job.id, 'translated')
      if (current === mediaVersion) media.value = URL.createObjectURL(blob)
      return
    }
    if (!url) {
      error.value = '暂无可用的下载地址，请刷新任务列表后重试'
      return
    }
    // 跨域直链的 download 属性可能被浏览器忽略，转成本地 URL 保留文件名。
    const response = await fetch(url)
    if (!response.ok) throw new Error('下载失败')
    const blob = await response.blob()
    if (current !== mediaVersion) return
    const objectUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = objectUrl
    a.download = row.name.replace(/\.mp4$/i, '') + '-' + label(row.job.target) + '.mp4'
    a.click()
    setTimeout(() => URL.revokeObjectURL(objectUrl), 30000)
  } catch {
    if (current === mediaVersion) {
      error.value = '成片加载失败，请稍后再试'
      selected.value = undefined
    }
  } finally { if (current === mediaVersion) action.value = '' }
}
function inspectFailure(row: Item) {
  failure.value = row
  diagnosis.value = ''
}
async function diagnose() {
  const row = failure.value
  if (!isLoggedIn.value || !row?.job.canDiagnose || diagnosing.value) return
  const current = version
  diagnosing.value = true
  try {
    const result = await diagnoseTask(row.job.id)
    if (current === version && row === failure.value) diagnosis.value = result.detail
  } catch {
    if (current === version && row === failure.value) diagnosis.value = '查询失败，未重新提交'
  } finally { if (current === version) diagnosing.value = false }
}

async function refresh(activeOnly = false) {
  if (!isLoggedIn.value) return
  if (timer) clearTimeout(timer)
  const current = ++pollVersion
  try {
    const ids = activeOnly ? items.value.filter(row => processing(row.job)).map(row => row.job.id) : undefined
    if (ids && !ids.length) return
    const rows = await getTasks(ids)
    if (current !== pollVersion) return
    if (ids) {
      // 返回结果包含刚结束的任务。已移除的任务不再轮询。
      const updates = new Map(rows.map(row => [row.job.id, row]))
      items.value = items.value.flatMap(row => processing(row.job) ? updates.get(row.job.id) ?? [] : row)
    } else {
      items.value = rows
    }
    if (!ids || rows.length < ids.length || rows.some(row => !processing(row.job))) {
      const request = ++balanceVersion
      void getTranslationBalance().then(balance => {
        if (request === balanceVersion) available.value = balance.translationAvailablePoints
      }).catch(() => { /* 保留上次余额 */ })
    }
    page.value = Math.min(page.value, Math.max(1, Math.ceil(items.value.length / pageSize.value)))
    pollFailed.value = false
  } catch { if (current === pollVersion) pollFailed.value = true }
  finally {
    if (current === pollVersion && items.value.some(row => processing(row.job)))
      timer = setTimeout(() => void refresh(true), 5000)
  }
}
async function changeTask(row: Item, change: (id: string) => Promise<boolean>) {
  if (!isLoggedIn.value || action.value) return
  const current = version
  action.value = row.job.id
  try {
    await change(row.job.id)
    if (current === version) await refresh()
  } catch (e) {
    if (current === version) error.value = e instanceof Error ? e.message : '任务操作失败'
  } finally { if (current === version) action.value = '' }
}
function remove(row: Item) {
  if (!processing(row.job)) return changeTask(row, removeTask)
}

// 请求断开时保留原批次和文件位置，重试由服务端返回已创建的任务。
const pending = new WeakMap<File | LibraryAsset, { batch: string; slot: number; languages: string }>()
async function submit() {
  if (!isLoggedIn.value || !enabled.value || busy.value || !inputs.value.length || !targets.value.length) return
  const current = version
  const batch = Array.from(crypto.getRandomValues(new Uint8Array(18)), n => n.toString(16).padStart(2, '0')).join('')
  busy.value = true
  error.value = ''
  const files = [...inputs.value]
  const languages = [sourceLanguage.value, ...targets.value.slice().sort()].join(',')
  const results = await Promise.allSettled(files.map(async (item, slot) => {
    if (!('source' in item)) await checkLocalVideo(item)
    if (current !== version || !isLoggedIn.value) return
    let request = pending.get(item)
    if (!request || request.languages !== languages) {
      request = { batch, slot, languages }
      pending.set(item, request)
    }
    return createTask(item, sourceLanguage.value, targets.value, request.batch, request.slot)
  }))
  if (current !== version) return
  inputs.value = files.filter((_,i) => results[i].status === 'rejected')
  const failed = results.find(r => r.status === 'rejected')
  if (failed?.status === 'rejected') error.value = failed.reason?.message || '部分视频提交失败，请重试'
  files.forEach((file, i) => { if (results[i].status === 'fulfilled') pending.delete(file) })
  page.value = 1
  busy.value = false
  await refresh()
}
function dispose() {
  version++
  pollVersion++
  balanceVersion++
  if (timer) clearTimeout(timer)
  closeMedia()
  inputs.value = []
  durations.value.clear()
  available.value = undefined
  pointsPerSecond.value = 0
  releasePreviews()
  items.value = []
  failure.value = undefined
  diagnosing.value = false
  diagnosis.value = action.value = error.value = ''
  page.value = 1
  pollFailed.value = busy.value = enabled.value = sourceOpen.value = false
}
const configFailed = ref(false)
watch([isLoggedIn,sessionVersion,() => userInfo.value?.id], () => {
  dispose()
  void loadConfig()
}, { immediate: true })
async function loadConfig() {
  configFailed.value = false
  const current = version
  notice.value = isLoggedIn.value ? '' : '请先登录后使用视频翻译。'
  if (!isLoggedIn.value) return
  try {
    const result = await config()
    if (current !== version) return
    groups.value = result.languageGroups?.length ? result.languageGroups : defaults
    if (result.sourceLanguages?.length) sourceOptions.value = result.sourceLanguages
    if (result.limits) limits.value = result.limits
    pointsPerSecond.value = Number(result.pointsPerSecond)
    const automatic = result.autoCompose && result.subtitleMode === 'overlay'
    enabled.value = pointsPerSecond.value > 0 && !!automatic && result.enabled && result.ready && result.textTranslation === 'seed-x' && !!result.seedXConfigured
      && result.eraseProvider === 'volcengine-cloud-v1' && !!result.cloudUpload && !!result.volcengineOcr
    notice.value = enabled.value ? '' : !(pointsPerSecond.value > 0) ? '请检查视频翻译积分单价并重启 Java 服务'
      : result.textTranslation !== 'seed-x'
      ? '请重启 Java 服务以启用豆包 Seed-X 翻译'
      : !automatic ? '请重启 Java 加载自动合成，并检查项目对象存储 COS 配置'
      : !result.seedXConfigured ? '请在 Java 服务端配置豆包语音 VOLCENGINE_SPEECH_API_KEY 并重启'
      : '请检查视频翻译服务配置和 MediaKit 授权'
    if (result.enabled) await refresh()
  } catch {
    if (current !== version) return
    configFailed.value = true
    notice.value = '视频翻译配置加载失败'
  }
}
onBeforeUnmount(dispose)
</script>
<style scoped lang="scss">
@use '@/assets/style/translation-form';

.upload-input { display: none; }
.upload-modes {
  display: inline-flex; overflow: hidden; border: 1px solid var(--color-border-whisper); border-radius: 10px;
  button { padding: 10px 18px; border: 0; background: transparent; color: var(--color-ink-primary); cursor: pointer; font: inherit; }
  button + button { border-left: 1px solid var(--color-border-whisper); }
  button.active { background: #333; color: white; }
  button:disabled { cursor: not-allowed; opacity: .5; }
}
.upload-hint, .upload-limits { color: var(--color-ink-secondary); font-size: 12px; line-height: 1.7; margin: 12px 0 16px; }
.upload-limits { margin: 12px 0 0; }
.video-inputs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.video-inputs--single { grid-template-columns: minmax(0, 1fr); }
.video-input, .video-input-add { position: relative; aspect-ratio: 1; min-width: 0; overflow: hidden; border-radius: 14px; background: var(--color-surface-1); }
.video-input video { display: block; width: 100%; height: 100%; object-fit: contain; }
.video-inputs--single .video-input { aspect-ratio: 3 / 2; }
.video-inputs--single .video-input-add {
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 2px dashed var(--color-workbench-line);
  border-radius: 18px;
  background: var(--color-surface-0);
  color: var(--color-ink-primary);
  font-size: 40px;
  &:hover { background: var(--color-workbench-tint); }
}
.video-input-add {
  display: grid; place-items: center; border: 0; color: var(--color-ink-secondary); cursor: pointer;
  font-size: 32px; transition: background .18s;
  &:hover { background: var(--color-border-whisper); }
  &:disabled { cursor: not-allowed; opacity: .5; }
}
.video-input__remove {
  position: absolute; top: 8px; right: 8px; width: 28px; height: 28px; display: grid; place-items: center;
  border: 0; border-radius: 50%; background: #626771; color: white; cursor: pointer;
  &:disabled { cursor: not-allowed; opacity: .5; }
}
.upload-modes button:focus-visible, .video-input-add:focus-visible, .video-input__remove:focus-visible {
  outline: 2px solid var(--color-workbench-blue); outline-offset: 2px;
}
.translation__fields { min-width: 0; }
.translation__languages {
  grid-template-columns: minmax(0, 2fr) 20px minmax(0, 3fr);
  align-items: start;
  > .anticon { align-self: center; }
  :deep(.ant-select-multiple) { height: auto; min-height: 44px; }
  :deep(.ant-select-multiple .ant-select-selector) { min-height: 44px; height: auto !important; padding: 4px 28px 4px 10px !important; }
  :deep(.ant-select-multiple .ant-select-selection-item) { height: 28px; line-height: 26px !important; margin: 2px 4px 2px 0; border-radius: 6px; }
  :deep(.ant-select-selection-item-content) { color: var(--color-ink-primary); }
}
.translation__footer { border-top: 0; }
.translation__footer :deep(.ant-btn-lg) { height: 48px; }
.translation__results {
  min-width: 0;
  overflow: auto;
  padding: 32px;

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
@media (max-width: 540px) { .translation__examples { grid-template-columns: 1fr; } }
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
.translation__actions {
  position: static;
  min-height: 44px;
  padding: 4px 0;
  background: transparent;
}
.translation__progress {
  height: 320px;
  box-sizing: border-box;
  background: var(--color-surface-0);
  color: var(--color-ink-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  gap: 16px;
  text-align: center;
  > .anticon {
    font-size: 28px;
  }
  small {
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--color-ink-secondary);
    font-size: 13px;
  }
}
@media (max-width: 960px) {
  .translation { height: auto; grid-template-columns: minmax(0, 1fr); }
  .translation__form { border-right: 0; }
  .translation__fields { overflow: visible; flex: auto; }
  .translation__results { overflow: visible; padding: 24px 16px; }
  .translation__grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr)); }
}
</style>

<style lang="scss">
.lab-language-menu.ant-select-dropdown {
  padding: 6px; border-radius: 14px;
  .ant-select-item-group { padding: 10px 12px 6px; color: #999; font-size: 12px; }
  .ant-select-item-option { padding: 10px 16px; min-height: 40px; border-radius: 8px; }
  .ant-select-item-option-selected:not(.ant-select-item-option-disabled) { background: #f5f5f5; font-weight: 500; }
}
</style>
