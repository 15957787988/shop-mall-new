<template>
  <PageContainer flush>
    <div class="studio studio--gallery">
      <aside class="studio__form">
        <div class="studio__form-scroll scroll-area">
          <section class="studio__section">
            <h3 class="studio__label">模型</h3>
            <Select
              v-model:value="modelId"
              :options="modelOptions"
              :loading="modelsLoading"
              placeholder="加载模型…"
              class="studio__control"
            />
            <p v-if="isLoggedIn && modelsError" class="studio__error">{{ modelsError }} <button type="button" @click="loadModels">重试</button></p>
            <p v-else-if="!modelsLoading && !models.length" class="studio__hint">暂无可用模型</p>
          </section>

          <section class="studio__section">
            <h3 class="studio__label">提示词</h3>
            <ReferencePrompt ref="promptEditor" v-model="prompt" :images="refImages" :rows="6" :maxlength="2000" />
          </section>

          <section class="studio__section">
            <h3 class="studio__label">参数</h3>
            <div class="studio__grid">
              <label
                v-if="
                  ratioOptions.length &&
                  !(currentModel?.model === 'gpt-image-2.6-flare' && outputFormat === 'gif')
                "
                class="studio__field"
              >
                <span>比例</span>
                <Select v-model:value="aspect" :options="ratioOptions" />
              </label>
              <label
                v-if="
                  resolutionOptions.length &&
                  !(currentModel?.model === 'gpt-image-2.6-flare' && outputFormat === 'gif')
                "
                class="studio__field"
              >
                <span>分辨率</span>
                <Select v-model:value="resolution" :options="resolutionOptions" />
              </label>
              <label v-if="currentModel?.model === 'gpt-image-2.6-flare'" class="studio__field">
                <span>输出格式</span>
                <Select v-model:value="outputFormat" :options="outputFormatOptions" />
              </label>
            </div>
          </section>

          <p
            v-if="currentModel?.model === 'gpt-image-2.6-flare' && outputFormat === 'gif'"
            class="studio__hint"
          >
            GIF 使用官方费用截图的预设值，完成后按平台实际费用 × 1.1 结算。
          </p>
          <p
            v-if="currentModel?.model === 'gpt-image-2.6-flare' && outputFormat === 'svg'"
            class="studio__hint"
          >
            SVG 使用官方费用截图的预设值，完成后按平台实际费用 × 1.1 多退少补。
          </p>
          <section v-if="maxRefs > 0" class="studio__section">
            <h3 class="studio__label">参考图</h3>
            <ImageUpload
              :key="`${modelId ?? 0}-${maxRefs}`"
              drag
              require-login
              :max-count="maxRefs"
              :file-size="10"
              :existing-urls="refImages"
              empty-desc="可选，作为生成参考"
              @upload-complete="refImages = $event"
            />
          </section>
        </div>

        <div class="studio__footer">
          <Button v-if="isLoggedIn" block @click="historyOpen = true">查看历史</Button>
          <Button
            type="primary"
            block
            size="large"
            :disabled="!isLoggedIn || !canSubmit"
            :title="currentModel?.pricing?.note"
            :loading="submitting"
            @click="handleGenerate"
          >
            {{ isLoggedIn ? '生成' + pointsText : '登录后生成' }}
          </Button>
        </div>
      </aside>

      <main class="studio__results scroll-area" ref="listEl">
        <!-- <header v-if="works.length" class="studio__results-heading">
          <div><h2>我的图片</h2><p>查看生成进度，预览和下载作品</p></div>
          <span class="studio__result-count">{{ total }} 个作品</span>
        </header> -->
        <div v-if="listLoading && !works.length" class="studio__empty">加载中…</div>
        <div v-else-if="isLoggedIn && pageFailed && !works.length" class="studio__empty">
          <button type="button" @click="fetchPage(true)">重新加载作品</button>
        </div>
        <CreationStarter v-else-if="!works.length" kind="image" @use-prompt="useExamplePrompt" />
        <div v-if="works.length" class="studio__gallery-grid">
          <article v-for="item in works" :key="item.id" class="studio__card">
            <div class="studio__card-body">
              <div class="studio__media">
                <button
                  v-if="imageSrc(item)"
                  type="button"
                  class="studio__poster"
                  aria-label="查看"
                  @click="openPreview(item)"
                >
                  <img :src="cosThumbnail(imageSrc(item))" alt="生成结果" />
                </button>
                <span v-else-if="isPending(item)" class="studio__media-wait">进行中</span>
                <span v-else class="studio__media-wait">{{
                  item.status === 30 ? '生成失败' : '结果暂不可用'
                }}</span>
              </div>
              <div v-if="!isPending(item)" class="studio__actions media-actions">
                <button
                  type="button"
                  class="studio__action media-action"
                  title="下载"
                  aria-label="下载"
                  :disabled="!imageSrc(item) || downloadingId === item.id"
                  @click="handleDownload(item)"
                >
                  <DownloadOutlined />
                </button>
                <button
                  type="button"
                  class="studio__action studio__action--danger media-action media-action--danger"
                  title="删除"
                  aria-label="删除"
                  :disabled="deletingId === item.id"
                  @click="handleDelete(item)"
                >
                  <DeleteOutlined />
                </button>
              </div>
            </div>
          </article>
        </div>
        <AutoLoadMore
          :has-more="hasMore"
          :loading="listLoading"
          :count="works.length"
          @load="loadMore"
        />
      </main>
    </div>
    <HistoryModal v-model:open="historyOpen" kind="image" />
    <Modal
      v-model:open="previewOpen"
      :footer="null"
      width="1080px"
      centered
      destroy-on-close
      wrap-class-name="studio-preview"
    >
      <div v-if="previewItem" class="studio-preview__body">
        <div class="studio-preview__stage">
          <img :src="imageSrc(previewItem)" alt="生成结果" />
          <div class="studio-preview__bar media-actions">
            <button class="media-action" aria-label="下载" title="下载"
              type="button"
              :disabled="downloadingId === previewItem.id"
              @click="handleDownload(previewItem)"
            >
              <DownloadOutlined />
              下载
            </button>
          </div>
        </div>
        <StudioPromptDetails v-if="previewItem" :work="previewItem" />
      </div>
    </Modal>
  </PageContainer>
</template>

<script setup lang="ts">
import { cosThumbnail } from '@/lib/image-assets'
import StudioPromptDetails from '@/components/studio/StudioPromptDetails.vue'
import ReferencePrompt from '@/components/studio/ReferencePrompt.vue'
import CreationStarter from '@/components/studio/CreationStarter.vue'
import AutoLoadMore from '@/components/ui/AutoLoadMore.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  PictureOutlined,
  DeleteOutlined,
  DownloadOutlined,
} from '@ant-design/icons-vue'
import { Button, Modal, Select } from 'ant-design-vue'
import PageContainer from '@/components/ui/PageContainer.vue'
import ImageUpload from '@/components/UploadFile/src/ImageUpload.vue'
import HistoryModal from './components/HistoryModal.vue'
import { useAuth } from '@/composables/useAuth'
import { formatModelPoints } from '@/lib/modelPricing'
import { modelQuote, useModelPoints } from '@/composables/useModelPoints'
import { useToast } from '@/composables/useToast'
import type { CommonAiModelItem } from '@/service/api/ai-model'
import {
  deleteStudioWork,
  downloadStudioFile,
  getStudioWork,
  loadStudioModels,
  pageStudioWorks,
  studioFileName,
  submitStudioImage,
  type StudioWork,
} from '@/pages/image/api'

const { isLoggedIn, openLogin } = useAuth()
const { addToast } = useToast()

const models = ref<CommonAiModelItem[]>([])
const modelsLoading = ref(true)
const pageFailed = ref(false)
const modelsError = ref('')
const modelId = ref<number>()
const route = useRoute()
const router = useRouter()
const promptEditor = ref<InstanceType<typeof ReferencePrompt>>()
async function useExamplePrompt(text: string) {
  prompt.value = text
  await nextTick()
  promptEditor.value?.focus()
  addToast('已填入提示词，可修改后生成', 'success')
}
// 从提示词工具带入的草稿仅用于编辑，独立于已有的自动生成入口。
const initialPrompt =
  route.query.prompt ?? (route.query.autoGenerate ? '' : window.history.state?.productPrompt)
const prompt = ref(typeof initialPrompt === 'string' ? initialPrompt.slice(0, 2000) : '')
watch(
  () => route.query.prompt,
  (value) => {
    if (typeof value === 'string') prompt.value = value.slice(0, 2000)
  }
)
const aspect = ref('')
const resolution = ref('')
const outputFormat = ref('png')
const outputFormatOptions = computed(() =>
  ['png', 'jpeg', 'webp', 'svg', 'gif'].map((value) => ({
    label: value,
    value,
    disabled: refImages.value.length > 0 && ['svg', 'gif'].includes(value),
  }))
)
const refImages = ref<string[]>([])
const submitting = ref(false)
const historyOpen = ref(false)

const works = ref<StudioWork[]>([])
const total = ref(0)
const pageNo = ref(1)
const listLoading = ref(false)
const downloadingId = ref<number>()
const deletingId = ref<number>()
const previewOpen = ref(false)
const previewItem = ref<StudioWork>()
const listEl = ref<HTMLElement | null>(null)
let pollTimer = 0
let pageSeq = 0

const currentModel = computed(() => models.value.find((item) => item.id === modelId.value))
const modelOptions = computed(() =>
  models.value.map((item) => ({
    label: item.name || item.model || String(item.id),
    value: item.id,
  }))
)
const ratioOptions = computed(() =>
  (currentModel.value?.ratio ?? []).filter(Boolean).map((value) => ({ label: value, value }))
)
const resolutionOptions = computed(() =>
  (currentModel.value?.resolution ?? []).filter(Boolean).map((value) => ({ label: value, value }))
)
const maxRefs = computed(() => {
  const limits = currentModel.value?.mediaLimits
  const raw = limits?.platformMaxImages ?? limits?.maxImages
  if (raw == null) return 9
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : 9
})
const estimatedPoints = useModelPoints(() =>
  modelQuote(currentModel.value, {
    resolution: resolution.value,
    outputFormat: currentModel.value?.model === 'gpt-image-2.6-flare' ? outputFormat.value : undefined,
    ratio: aspect.value,
    imageCount: refImages.value.length,
  })
)
const pointsText = computed(() => `（${formatModelPoints(estimatedPoints.value)}）`)
const canSubmit = computed(() =>
  Boolean(
    !submitting.value && modelId.value && prompt.value.trim() && estimatedPoints.value != null
  )
)
const hasMore = computed(() => works.value.length < total.value)

function isPending(item: StudioWork) {
  return item.status === 0 || item.status === 10 || item.status === 11 || item.status === 12
}

function imageSrc(item: StudioWork) {
  if (item.picUrl) return item.picUrl
  const first = item.picUrls?.[0]
  if (!first) return ''
  if (typeof first === 'string') return first
  return first.url || ''
}

function openPreview(item: StudioWork) {
  if (!imageSrc(item)) return
  previewItem.value = item
  previewOpen.value = true
}


function syncModelFields() {
  const ratios = ratioOptions.value.map((item) => item.value)
  const resolutions = resolutionOptions.value.map((item) => item.value)
  if (!ratios.includes(aspect.value)) aspect.value = ratios[0] ?? ''
  if (!resolutions.includes(resolution.value)) resolution.value = resolutions[0] ?? ''
  if (refImages.value.length > maxRefs.value) {
    refImages.value = refImages.value.slice(0, maxRefs.value)
  }
}

watch(modelId, syncModelFields)
watch(
  () => refImages.value.length,
  (count) => {
    if (count && ['svg', 'gif'].includes(outputFormat.value)) outputFormat.value = 'png'
  }
)

async function loadModels() {
  modelsLoading.value = true
  modelsError.value = ''
  try {
    models.value = await loadStudioModels('image')
    const qModelId = Number(route.query.modelId)
    const matchedModel = models.value.find((item) => item.id === qModelId && !item.disabled)
    modelId.value = matchedModel ? matchedModel.id : models.value[0]?.id
    await nextTick()
    syncModelFields()
    const qRatio = typeof route.query.ratio === 'string' ? route.query.ratio : ''
    if (qRatio && ratioOptions.value.some((item) => item.value === qRatio)) aspect.value = qRatio
    const qRes = typeof route.query.resolution === 'string' ? route.query.resolution : ''
    if (qRes) {
      const matchedRes = resolutionOptions.value.find(
        (item) => item.value.toLowerCase() === qRes.toLowerCase()
      )
      if (matchedRes) resolution.value = matchedRes.value
    }
    const qFmt = typeof route.query.outputFormat === 'string' ? route.query.outputFormat.toLowerCase() : ''
    if (qFmt && outputFormatOptions.value.some((item) => item.value === qFmt)) outputFormat.value = qFmt
    if (route.query.autoGenerate === '1') {
      const nextQuery = { ...route.query }
      delete nextQuery.autoGenerate
      void router.replace({ query: nextQuery })
      if (canSubmit.value) void handleGenerate()
    }
  } catch (error: unknown) {
    models.value = []
    const msg = error instanceof Error ? error.message : '模型加载失败'
    modelsError.value = msg.includes('登录') ? '请先登录' : msg
  } finally {
    modelsLoading.value = false
  }
}

async function fetchPage(reset: boolean) {
  if (listLoading.value && !reset) return
  const seq = ++pageSeq
  listLoading.value = true
  const nextPage = reset ? 1 : pageNo.value + 1
  try {
    const page = await pageStudioWorks('image', nextPage, 10, 'image')
    if (seq !== pageSeq) return
    pageFailed.value = false
    const list = page.list ?? []
    works.value = reset ? list : works.value.concat(list)
    total.value = list.length ? page.total ?? works.value.length : works.value.length
    pageNo.value = nextPage
    schedulePoll()
  } catch (error: unknown) {
    if (seq !== pageSeq) return
    pageFailed.value = true
    const msg = error instanceof Error ? error.message : '作品加载失败'
    if (!msg.includes('登录')) addToast(msg, 'error')
  } finally {
    if (seq === pageSeq) listLoading.value = false
  }
}

function loadMore() {
  void fetchPage(false)
}

function schedulePoll() {
  window.clearInterval(pollTimer)
  if (!works.value.some(isPending)) return
  pollTimer = window.setInterval(() => {
    void refreshPending()
  }, 4000)
}

async function refreshPending() {
  const pending = works.value.filter(isPending)
  if (!pending.length) {
    window.clearInterval(pollTimer)
    return
  }
  await Promise.all(
    pending.map(async (item) => {
      try {
        const fresh = await getStudioWork('image', item.id)
        if (!fresh) return
        const index = works.value.findIndex((row) => row.id === item.id)
        if (index >= 0) works.value[index] = fresh
      } catch {
        // 单条轮询失败下轮再试
      }
    })
  )
}

async function handleDownload(item: StudioWork) {
  const url = imageSrc(item)
  if (!url || downloadingId.value) return
  downloadingId.value = item.id
  try {
    await downloadStudioFile(url, studioFileName('image', item.id, url))
  } catch (error: unknown) {
    addToast(error instanceof Error ? error.message : '下载失败', 'error')
  } finally {
    downloadingId.value = undefined
  }
}

function handleDelete(item: StudioWork) {
  Modal.confirm({
    title: '删除这条作品？',
    content: '删除后无法恢复。',
    okText: '删除',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      deletingId.value = item.id
      try {
        await deleteStudioWork('image', item.id)
        works.value = works.value.filter((row) => row.id !== item.id)
        total.value = Math.max(0, total.value - 1)
      } catch (error: unknown) {
        addToast(error instanceof Error ? error.message : '删除失败', 'error')
        throw error
      } finally {
        deletingId.value = undefined
      }
    },
  })
}

async function handleGenerate() {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }
  if (!canSubmit.value || !modelId.value) return
  submitting.value = true
  try {
    await submitStudioImage({
      modelId: modelId.value,
      model: currentModel.value?.model,
      prompt: prompt.value.trim(),
      aspectRatio: aspect.value || undefined,
      resolution: resolution.value || undefined,
      output_format:
        currentModel.value?.model === 'gpt-image-2.6-flare' ? outputFormat.value : undefined,
      image: refImages.value.length ? refImages.value : undefined,
    })
    listEl.value?.scrollTo({ top: 0 })
    await fetchPage(true)
  } catch (error: unknown) {
    addToast(error instanceof Error ? error.message : '生成失败', 'error')
  } finally {
    submitting.value = false
  }
}

watch(isLoggedIn, (loggedIn) => {
  if (!loggedIn) {
    pageSeq++
    window.clearInterval(pollTimer)
    listLoading.value = false
    historyOpen.value = false
    works.value = []
    total.value = 0
    return
  }
  if (!models.value.length || modelsError.value) void loadModels()
  void fetchPage(true)
})

onMounted(() => {
  if (!isLoggedIn.value) {
    void loadModels()
    // 游客确认登录后仍须先查看计费，再主动提交。
    if (route.query.autoGenerate === '1') {
      const nextQuery = { ...route.query }
      delete nextQuery.autoGenerate
      void router.replace({ query: nextQuery })
      openLogin()
    }
    return
  }
  void loadModels()
  void fetchPage(true)
})

onBeforeUnmount(() => {
  window.clearInterval(pollTimer)
})
</script>

<style lang="scss" src="./image.scss"></style>
