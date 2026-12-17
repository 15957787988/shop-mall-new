<template>
  <div
    :id="inputId"
    class="upload-file"
    :class="[$attrs.class, { 'upload-file--media': libraryKinds.length > 0 && drag && !customTrigger }]"
  >
    <MediaSourceDialog
      v-model:open="sourceOpen"
      :kinds="libraryKinds"
      :max-count="Math.max(0, limit - fileList.length)"
      :exclude-urls="fileList.map((item) => item.url || '')"
      @local="selectLocal"
      @select="selectAssets"
    />
    <div v-if="drag && libraryKinds.length > 0 && !customTrigger" class="upload-file__media-grid">
      <div v-for="(file, index) in fileList" :key="file.uid" class="upload-file__media-item">
        <ReferenceVideoPreview
          v-if="isVideoFile(file)"
          :src="file.url || ''"
          class="upload-file__media-preview"
        />
        <div v-else class="upload-file__audio-card" :title="file.name">
          <SoundOutlined class="upload-file__audio-icon" />
          <span class="upload-file__audio-name">{{ file.name }}</span>
          <audio
            v-if="isAudioFile(file) && file.url"
            :src="file.url"
            controls
            preload="metadata"
            class="upload-file__audio-player"
          />
        </div>
        <div v-if="file.status === 'uploading'" class="upload-file__loading-overlay">
          <Spin size="small" />
        </div>
        <button
          v-if="!disabled"
          type="button"
          class="upload-file__media-remove"
          aria-label="删除素材"
          @click.stop="removeAt(index)"
        >
          <CloseOutlined />
        </button>
      </div>
      <Upload.Dragger
        v-show="fileList.length < limit && !disabled"
        v-model:file-list="fileList"
        :accept="resolvedAccept"
        :disabled="disabled"
        :max-count="limit"
        :multiple="limit > 1"
        :show-upload-list="false"
        :open-file-dialog-on-click="false"
        :before-upload="beforeUpload"
        :custom-request="customRequest"
        @remove="handleRemove"
      >
        <div
          role="button"
          tabindex="0"
          @click.stop="openSources"
          @keydown.enter.prevent.stop="openSources"
          @keydown.space.prevent.stop="openSources"
        >
          <div class="upload-file__tile">
            <PlusOutlined aria-hidden="true" />
            <!-- <span>{{ fileList.length > 0 ? '添加' : '点击或拖拽上传' }}</span> -->
          </div>
        </div>
      </Upload.Dragger>
    </div>
    <Upload.Dragger
      v-else-if="drag"
      v-model:file-list="fileList"
      :accept="resolvedAccept"
      :disabled="disabled"
      :max-count="limit"
      :multiple="limit > 1"
      :show-upload-list="true"
      :open-file-dialog-on-click="false"
      :before-upload="beforeUpload"
      :custom-request="customRequest"
      @remove="handleRemove"
    >
      <template #itemRender="{ file, actions, originNode }">
        <div
          v-if="libraryKinds.length === 1 && libraryKinds[0] === 'video' && file.url"
          class="upload-file__video"
        >
          <ReferenceVideoPreview :src="file.url" />
          <button
            v-if="!disabled"
            type="button"
            class="upload-file__video-remove"
            aria-label="删除参考视频"
            @click.stop="actions.remove()"
          >
            ×
          </button>
        </div>
        <component :is="originNode" v-else />
      </template>
      <div
        role="button"
        tabindex="0"
        @click.stop="openSources"
        @keydown.enter.prevent.stop="openSources"
        @keydown.space.prevent.stop="openSources"
      >
        <div v-if="libraryKinds.length && !customTrigger" class="upload-file__tile">
          <PlusOutlined aria-hidden="true" />
        </div>
        <slot v-else>
          <p class="upload-file__default-text">点击或拖拽上传文件</p>
        </slot>
      </div>
    </Upload.Dragger>

    <Upload
      v-else
      v-model:file-list="fileList"
      :accept="resolvedAccept"
      :disabled="disabled"
      :max-count="limit"
      :multiple="limit > 1"
      :show-upload-list="true"
      :open-file-dialog-on-click="false"
      :before-upload="beforeUpload"
      :custom-request="customRequest"
      @remove="handleRemove"
    >
      <template #itemRender="{ file, actions, originNode }">
        <div
          v-if="libraryKinds.length === 1 && libraryKinds[0] === 'video' && file.url"
          class="upload-file__video"
        >
          <ReferenceVideoPreview :src="file.url" />
          <button
            v-if="!disabled"
            type="button"
            class="upload-file__video-remove"
            aria-label="删除参考视频"
            @click.stop="actions.remove()"
          >
            ×
          </button>
        </div>
        <component :is="originNode" v-else />
      </template>
      <div
        role="button"
        tabindex="0"
        @click.stop="openSources"
        @keydown.enter.prevent.stop="openSources"
        @keydown.space.prevent.stop="openSources"
      >
        <slot>
          <Button type="primary">选取文件</Button>
        </slot>
      </div>
    </Upload>

    <div v-if="isShowTip" class="upload-file__tip">
      大小不超过 <b>{{ fileSize }}MB</b>，格式为 <b>{{ fileType.join('/') }}</b>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuth } from '@/composables/useAuth'
import { computed, ref, watch } from 'vue'
import ReferenceVideoPreview from '@/components/studio/ReferenceVideoPreview.vue'
import { CloseOutlined, PlusOutlined, SoundOutlined } from '@ant-design/icons-vue'
import { Upload, Button, Spin } from 'ant-design-vue'
import type { UploadFile, UploadProps } from 'ant-design-vue'
import { uploadFile } from '@/components/UploadFile/api'
import { useToast } from '@/composables/useToast'
import MediaSourceDialog from '@/components/AssetLibrary/MediaSourceDialog.vue'
import type { LibraryAsset } from '@/components/AssetLibrary/api'
import { validateLibrarySelection } from '@/components/AssetLibrary/selection'

defineOptions({ name: 'UploadFile' })

const props = withDefaults(
  defineProps<{
    modelValue: string | string[]
    fileType?: string[]
    fileSize?: number
    limit?: number
    drag?: boolean
    isShowTip?: boolean
    disabled?: boolean
    accept?: string
    customTrigger?: boolean
    beforeUploadHook?: UploadProps['beforeUpload']
    beforeLibrarySelect?: (urls: string[]) => Promise<void>
  }>(),
  {
    fileType: () => ['doc', 'xls', 'ppt', 'txt', 'pdf'],
    fileSize: 5,
    limit: 5,
    drag: false,
    isShowTip: true,
    disabled: false,
    accept: '',
    customTrigger: false,
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string | string[]]
  change: [file: UploadFile]
  uploadingChange: [uploading: boolean]
}>()

const { addToast } = useToast()
const { isLoggedIn, openLogin } = useAuth()
const fileList = ref<UploadFile[]>([])
const activeUploads = ref(0)
const uploading = computed(() => activeUploads.value > 0)
watch(uploading, value => emit('uploadingChange', value))
const sourceOpen = ref(false)
const libraryKinds = computed<LibraryAsset['kind'][]>(() => {
  const types = props.fileType.join(',').toLowerCase()
  return (['image', 'video', 'audio'] as const).filter((kind) =>
    ({
      image: /image|jpg|jpeg|png|webp|gif/,
      video: /video|mp4|mov|webm/,
      audio: /audio|mp3|wav|m4a|ogg/,
    }[kind].test(types))
  )
})
function openSources() {
  if (!isLoggedIn.value) { openLogin(); return }
  if (props.disabled || uploading.value || fileList.value.length >= props.limit) return
  if (!libraryKinds.value.length) selectLocal()
  else sourceOpen.value = true
}
function selectLocal() {
  if (!isLoggedIn.value) { openLogin(); return }
  document.querySelector<HTMLInputElement>(`#${inputId} input[type="file"]`)?.click()
}
const inputId = `media-upload-${Math.random().toString(36).slice(2)}`
async function selectAssets(assets: LibraryAsset[]) {
  if (!isLoggedIn.value) { openLogin(); return }
  if (props.disabled || uploading.value) return
  activeUploads.value += 1
  try {
    const fresh = validateLibrarySelection(
      assets,
      fileList.value.map((file) => file.url || ''),
      props.limit,
      props.fileType,
      props.fileSize
    )
    await props.beforeLibrarySelect?.(
      [...fileList.value.map((file) => file.url || ''), ...fresh.map((asset) => asset.url)].filter(
        Boolean
      )
    )
    for (const asset of fresh)
      fileList.value.push({
        uid: `asset-${asset.source}-${asset.id}`,
        name: asset.name,
        status: 'done',
        url: asset.url,
      })
    emitUpdateModelValue()
    sourceOpen.value = false
  } catch (error) {
    addToast(error instanceof Error ? error.message : '素材不可用', 'error')
  } finally {
    activeUploads.value = Math.max(0, activeUploads.value - 1)
  }
}

const resolvedAccept = computed(() => props.accept || props.fileType.join(','))

function urlsFromModelValue(val: string | string[]): string[] {
  if (!val) return []
  if (Array.isArray(val)) return val.filter(Boolean)
  return val
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function syncFileListFromModel(val: string | string[]) {
  const urls = urlsFromModelValue(val)
  fileList.value = urls.map((url, index) => ({
    uid: `${index}-${url}`,
    name: url.substring(url.lastIndexOf('/') + 1) || `file-${index + 1}`,
    status: 'done',
    url,
  }))
}

function emitUpdateModelValue() {
  const urls = fileList.value
    .filter((file) => file.status === 'done')
    .map((file) => file.url || (file.response as { url?: string } | undefined)?.url)
    .filter((url): url is string => Boolean(url))

  if (props.limit === 1 || typeof props.modelValue === 'string') {
    emit('update:modelValue', urls[0] ?? '')
    return
  }
  emit('update:modelValue', urls)
}

watch(
  () => props.modelValue,
  (val) => {
    const next = urlsFromModelValue(val)
    const doneUrls = fileList.value
      .filter((file) => file.status === 'done')
      .map((file) => file.url || (file.response as { url?: string } | undefined)?.url)
      .filter((url): url is string => Boolean(url))
    if (doneUrls.join('|') === next.join('|')) return
    if (!val || (Array.isArray(val) && val.length === 0)) {
      if (!fileList.value.some((file) => file.status === 'uploading')) {
        fileList.value = []
      }
      return
    }
    syncFileListFromModel(val)
  },
  { immediate: true, deep: true }
)

function matchFileType(file: File): boolean {
  let fileExtension = ''
  if (file.name.lastIndexOf('.') > -1) {
    fileExtension = file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase()
  }
  return props.fileType.some((type) => {
    const normalized = type.toLowerCase()
    if (file.type && file.type.toLowerCase().includes(normalized)) return true
    return Boolean(
      fileExtension && (fileExtension === normalized || normalized.includes(fileExtension))
    )
  })
}

const beforeUpload: UploadProps['beforeUpload'] = async (file, uploadFiles) => {
  if (!isLoggedIn.value) { openLogin(); return Upload.LIST_IGNORE }
  if (props.beforeUploadHook) {
    const hookResult = await props.beforeUploadHook(file, uploadFiles)
    if (hookResult === false || hookResult === Upload.LIST_IGNORE) {
      return Upload.LIST_IGNORE
    }
  }

  const batchOffset = Math.max(0, uploadFiles?.indexOf(file) ?? 0)
  if (fileList.value.length + batchOffset >= props.limit) {
    addToast(`上传文件数量不能超过 ${props.limit} 个`, 'error')
    return Upload.LIST_IGNORE
  }

  if (!matchFileType(file)) {
    addToast(`文件格式不正确，请上传 ${props.fileType.join('/')} 格式`, 'error')
    return Upload.LIST_IGNORE
  }

  if (file.size / 1024 / 1024 >= props.fileSize) {
    addToast(`上传文件大小不能超过 ${props.fileSize}MB`, 'error')
    return Upload.LIST_IGNORE
  }

  return true
}

type UploadRequestOption = Parameters<NonNullable<UploadProps['customRequest']>>[0]

async function customRequest(options: UploadRequestOption) {
  const { file, onSuccess, onError, onProgress } = options
  activeUploads.value += 1
  try {
    onProgress?.({ percent: 30 })
    const url = await uploadFile(file as File)
    ;(file as UploadFile).url = url
    onProgress?.({ percent: 100 })
    onSuccess?.({ url })
    queueMicrotask(() => emitUpdateModelValue())
    addToast('上传成功', 'success')
  } catch (err) {
    const msg = err instanceof Error ? err.message : '上传失败'
    addToast(msg, 'error')
    onError?.(err as Error)
  } finally {
    activeUploads.value = Math.max(0, activeUploads.value - 1)
  }
}

function handleRemove() {
  queueMicrotask(() => emitUpdateModelValue())
  return true
}
function removeAt(index: number) {
  if (props.disabled) return
  fileList.value.splice(index, 1)
  emitUpdateModelValue()
}
function isVideoFile(file: UploadFile): boolean {
  if (libraryKinds.value.length === 1 && libraryKinds.value[0] === 'video') return true
  return /\.(mp4|mov|webm|mkv|avi)(\?|$)/i.test(file.url || file.name || '')
}
function isAudioFile(file: UploadFile): boolean {
  if (libraryKinds.value.length === 1 && libraryKinds.value[0] === 'audio') return true
  return /\.(mp3|wav|m4a|ogg)(\?|$)/i.test(file.url || file.name || '')
}
</script>

<style scoped lang="scss">
.upload-file__media-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-start;
}
.upload-file__media-item {
  position: relative;
  width: 128px;
  height: 128px;
  border-radius: 12px;
  overflow: hidden;
  background: var(--color-surface-1);
  flex-shrink: 0;
}
.upload-file__media-preview {
  width: 100%;
  height: 100%;
  border-radius: 12px;
  object-fit: cover;
}
.upload-file__audio-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 100%;
  padding: 10px 8px;
  text-align: center;
  background: var(--color-surface-1);
}
.upload-file__audio-icon {
  font-size: 22px;
  color: var(--color-ink-secondary);
}
.upload-file__audio-name {
  width: 100%;
  font-size: 11px;
  line-height: 1.3;
  color: var(--color-ink-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.upload-file__audio-player {
  width: 100%;
  height: 26px;
}
.upload-file__loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.72);
}
.upload-file__media-remove {
  position: absolute;
  top: 6px;
  right: 6px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.62);
  color: #fff;
  font-size: 11px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.18s ease, background 0.18s ease;
  &:hover {
    background: rgba(15, 23, 42, 0.85);
  }
}
.upload-file__media-item:hover .upload-file__media-remove,
.upload-file__media-item:focus-within .upload-file__media-remove {
  opacity: 1;
}
.upload-file__video {
  position: relative;
  width: 120px;
  margin-block: 8px;
}
.upload-file__video-remove {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 8px;
  background: var(--color-surface-0);
  color: var(--color-ink-primary);
  cursor: pointer;
}
@media (hover: hover) {
  .upload-file__video-remove {
    opacity: 0;
  }
  .upload-file__video:hover .upload-file__video-remove,
  .upload-file__video:focus-within .upload-file__video-remove {
    opacity: 1;
  }
}

.upload-file {
  width: 100%;

  :deep(.ant-upload-drag) {
    border-radius: 12px;
    border-color: var(--color-border-whisper);
    background: var(--color-surface-1);
  }

  :deep(.ant-upload-drag:not(.ant-upload-disabled):hover) {
    border-color: var(--color-creative-violet);
  }

  &__default-text {
    margin: 0;
    font-size: 14px;
    color: var(--color-ink-secondary);
  }

  &__tip {
    margin-top: 8px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--color-ink-muted);

    b {
      color: #ef4444;
      font-weight: 600;
    }
  }
}
</style>
