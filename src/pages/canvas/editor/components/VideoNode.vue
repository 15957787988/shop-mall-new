<script setup>
import { ref, computed, onBeforeUnmount, watch, inject } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { useMediaLayout } from '../../composables/useMediaLayout'
import { mediaAspect } from '../../utils/mediaLayout.mjs'
import { useFlowStore } from '../../stores/flowStore'
import { uploadCanvasFile } from '../../utils/uploadFile'
import { getGenCount, resolveVideoDimensionsFromSettings } from '../../utils/resolveNodeGenMeta'
import { clearGenFailLabel } from '../../utils/genFailPatch'
import { readVideoDuration, validateVideoSingleDuration } from '../../utils/videoConstraints'
import { DeleteOutlined } from '@ant-design/icons-vue'
import { useMessage } from '../../shims/message'
import { useCanvasVideo } from '../../composables/useCanvasVideo'
import NodeHeader from './NodeHeader.vue'
import { isDepthPendingNode, isDepthActive, depthTaskLabel, VIDEO_DEPTH_SAVE } from '../../utils/videoDepth'
import VideoDepthPanel from './VideoDepthPanel.vue'
import NodeGenerationHistory from './NodeGenerationHistory.vue'
import NodeAddButton from './NodeAddButton.vue'
import NodeGenLoading from './NodeGenLoading.vue'
import ReplaceMediaMenu from './ReplaceMediaMenu.vue'
import MediaSourceDialog from '@/components/AssetLibrary/MediaSourceDialog.vue'
import { validateLibrarySelection } from '@/components/AssetLibrary/selection'
import { useRoute } from 'vue-router'
import { readAssetDuration } from '@/components/AssetLibrary/mediaMetadata'

const props = defineProps({
  id: String,
  type: String,
  data: Object,
  selected: Boolean,
})

const store = useFlowStore()
const depthPanelRef = ref(null)
const saveCanvas = inject(VIDEO_DEPTH_SAVE, null)
let disposed = false
onBeforeUnmount(() => {
  disposed = true
})
const message = useMessage()
const { getNodes, refreshNodeInternals } = useMediaLayout(props)
const uploading = ref(false)
const fileInputRef = ref(null)
const sourceOpen = ref(false)
const route = useRoute()
const isUploading = computed(() => uploading.value || !!props.data?.uploading)
const fileName = ref(props.data.fileName || '')
const videoAspect = ref('')
const videoRef = ref(null)
const playerRef = ref(null)
const playing = ref(false)
const muted = ref(false)
const currentTime = ref(0)
const mediaDuration = ref(0)
const playbackDuration = computed(() => {
  const duration = mediaDuration.value || Number(props.data?.duration)
  return Number.isFinite(duration) && duration > 0 ? duration : 0
})
const coverVisible = ref(!!props.data?.poster)
// 以最近一次交互为准，已选中的节点在鼠标移出时也应暂停。
const previewActive = ref(props.selected)
useCanvasVideo(videoRef, props.id)

// Only request posterless first frames near the viewport. play() can always start immediately.
const nearViewport = ref(false)
watch(playerRef, (element, _, cleanup) => {
  nearViewport.value = false
  if (!element) return
  if (typeof IntersectionObserver === 'undefined') {
    nearViewport.value = true
    return
  }
  const observer = new IntersectionObserver(entries => {
    if (element !== playerRef.value || !entries.some(entry => entry.isIntersecting)) return
    nearViewport.value = true
    observer.disconnect()
  }, { rootMargin: '240px' })
  observer.observe(element)
  cleanup(() => observer.disconnect())
}, { flush: 'post' })

let requiresManualPlay = false

function onVideoEnded(event) {
  if (event.target !== videoRef.value) return
  requiresManualPlay = true
  playing.value = false
  event.target.currentTime = 0
  currentTime.value = 0
}

function playVideo(manual = false) {
  if (requiresManualPlay && !manual) return
  const video = videoRef.value
  if (!previewActive.value || !video) return
  // 浏览器阻止有声自动播放时保持暂停，等待用户点击播放。
  video.play().catch(() => {
    if (video === videoRef.value && video.paused) playing.value = false
  })
}

function onVideoEnter() {
  previewActive.value = true
  playVideo()
}

function onVideoLeave() {
  previewActive.value = false
  videoRef.value?.pause()
}

watch(() => props.selected, (selected) => {
  if (selected) onVideoEnter()
  else onVideoLeave()
})
watch(videoRef, () => playVideo(), { flush: 'post' })

watch(
  () => props.data?.src,
  () => {
    videoAspect.value = ''
    requiresManualPlay = false
    coverVisible.value = !!props.data?.poster
    currentTime.value = 0
    mediaDuration.value = 0
    playing.value = false
  }
)

watch(() => props.data?.poster, poster => { coverVisible.value = !!poster && !playing.value })

function onVideoPlay() {
  if (!previewActive.value) {
    videoRef.value?.pause()
    return
  }
  coverVisible.value = false
  playing.value = true
}

function togglePlayback() {
  const video = videoRef.value
  if (!video) return
  if (video.paused) playVideo(true)
  else video.pause()
}

function seekVideo(event) {
  const time = Number(event.target.value)
  if (!videoRef.value || !Number.isFinite(time) || !playbackDuration.value) return
  const target = Math.max(0, Math.min(time, playbackDuration.value))
  try {
    videoRef.value.currentTime = target
    currentTime.value = target
  } catch {
    message.error('视频尚未就绪，请稍后拖动进度条')
  }
}

function toggleMute() {
  if (videoRef.value) videoRef.value.muted = !videoRef.value.muted
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement === playerRef.value) await document.exitFullscreen()
    else await playerRef.value?.requestFullscreen()
  } catch {
    message.error('无法进入全屏，请使用预览功能')
  }
}

function formatVideoTime(value) {
  const seconds = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

const VIDEO_ACCEPT = 'video/mp4,video/quicktime,.mp4,.mov'

watch(
  [() => props.data?.src, () => props.data?.generating, () => props.data?.genError, () => props.data?.depthState, isUploading],
  () => refreshNodeInternals()
)

// ── Upload ────────────────────────────────────────────────────────────────────
function clearVideo(e) {
  e.stopPropagation()
  if (document.fullscreenElement === playerRef.value) return
  fileName.value = ''
  videoAspect.value = ''
  patchData({
    src: '', poster: '', outputValue: '', fileName: '', duration: 0,
    fileSize: null, fileSizeUrl: '',
  })
  refreshNodeInternals()
}

let paintedSrc = ''
function paintPausedFrame(el) {
  if (!el || disposed || !el.paused) return
  const src = el.currentSrc || el.src || ''
  if (!src || paintedSrc === src) return
  const duration = Number(el.duration)
  if (!Number.isFinite(duration) || duration <= 0) return
  paintedSrc = src
  const frame = Math.min(0.1, Math.max(duration - 0.01, 0))
  if (el.currentTime < 0.01 && frame > 0) el.currentTime = frame
}

function syncVideoDuration(el) {
  const duration = Number(el?.duration)
  if (disposed || !Number.isFinite(duration) || duration <= 0) return
  mediaDuration.value = duration
  if (Math.abs((Number(props.data?.duration) || 0) - duration) > 0.01) patchData({ duration })
}

function onVideoMeta(e) {
  if (disposed) return
  const el = e?.target
  syncVideoDuration(el)
  if (!el?.videoWidth || !el?.videoHeight) {
    return
  }
  videoAspect.value = `${el.videoWidth} / ${el.videoHeight}`
  paintPausedFrame(el)
  refreshNodeInternals()
}

async function applyMediaUrl(url, name = '', duration = 0, completed = false, fileSize = null) {
  if (disposed) return
  fileName.value = name || '资产视频'
  const label = clearGenFailLabel('video', props.data?.label)
  const patch = {
    src: url,
    duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
    poster: '',
    outputValue: url,
    fileName: fileName.value,
    fileSize,
    fileSizeUrl: url,
    genError: '',
    uploadError: '',
    ...(label ? { label } : {}),
  }
  const commit = completed
    ? (patch) => store.updateNodeResult(props.id, patch, getNodes.value)
    : patchData
  commit(patch)
  refreshNodeInternals()
}

async function onLocalUpload(file) {
  if (disposed || !store.canEditNode(props.id) || isUploading.value || isGenerating.value) return
  uploading.value = true
  patchData({ uploadError: '' })
  try {
    let dur
    try {
      dur = await readVideoDuration(file)
    } catch {
      if (!disposed) message.error('无法读取视频时长，请更换文件后重试')
      return
    }
    if (disposed) return
    const err = validateVideoSingleDuration(dur)
    if (err) {
      message.error(err)
      return
    }
    const url = await uploadCanvasFile(file)
    if (disposed) return
    await applyMediaUrl(url, file.name, dur, true, file.size)
  } catch (error) {
    if (disposed) return
    const content = error.message || '视频上传失败，请重试'
    patchData({ uploadError: content })
    message.error(content)
  } finally {
    uploading.value = false
  }
}

function triggerLocalUpload() {
  if (store.canEditNode(props.id)) fileInputRef.value?.click()
}

function openLibrary() {
  if (store.canEditNode(props.id)) sourceOpen.value = true
}

async function selectLibraryAssets(assets) {
  if (disposed || !store.canEditNode(props.id) || isUploading.value || isGenerating.value) return
  uploading.value = true
  try {
    const [asset] = validateLibrarySelection(assets, [], 1, ['mp4', 'mov'])
    if (!asset) return
    const dur = await readAssetDuration(asset.url, 'video')
    const error = validateVideoSingleDuration(dur)
    if (error) throw new Error(error)
    if (disposed || !store.canEditNode(props.id)) return
    await applyMediaUrl(asset.url, asset.name, dur, true, asset.fileSize ?? null)
    sourceOpen.value = false
  } catch (error) {
    message.error(error.message || '素材不可用')
  } finally {
    uploading.value = false
  }
}

function onLocalFileChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (file) {
    void onLocalUpload(file)
  }
}

const isUpload = computed(() => props.type === 'videoUploadNode' || props.type === 'videoNode')
const isGenMode = computed(() => props.type === 'videoGenNode' || props.type === 'videoNode')
const showTargetHandle = computed(
  () => isGenMode.value || isUpload.value || !!props.data?.fromFrame
)
const isGenerating = computed(
  () =>
    !props.data?.genWaitTimedOut &&
    (!!props.data?.generating ||
      (!!props.data?.genTaskId && !props.data?.src && !props.data?.genError))
)
const genError = computed(() => {
  if (props.data?.generating && !props.data?.genWaitTimedOut) {
    return ''
  }
  if (props.data?.genError) {
    return props.data.genError
  }
  if (!props.data?.src && /失败/.test(props.data?.label || '')) {
    return '生成失败，请重试'
  }
  return ''
})

const genCount = computed(() => (isGenMode.value ? getGenCount(props.data?.settings, 'video') : 1))
const showMultiGenPlaceholder = computed(
  () => !props.data?.src && !genError.value && isGenMode.value && genCount.value > 1
)
const headerDimensions = computed(() => {
  if (props.data?.dimensions) {
    return props.data.dimensions
  }
  if (isGenMode.value) {
    return resolveVideoDimensionsFromSettings(props.data?.settings)
  }
  return ''
})
const isAgentSource = computed(
  () => props.data?.source === 'mcp' || props.data?.genSource === 'mcp'
)

function patchData(data) {
  if (disposed) return
  store.updateNodeData(props.id, data, getNodes.value)
}

const hasVideo = computed(() => !!props.data.src)
const depthPending = computed(() => isDepthPendingNode({ data: props.data }))
const depthWorking = computed(() => depthPending.value && (
  props.data.depthState === 'SUBMITTING' || isDepthActive({ state: props.data.depthState })
))
const depthHint = computed(() => depthTaskLabel({ state: props.data.depthState, stage: props.data.depthStage }))

const isLegacyVideoWithoutHistory = computed(() => {
  const data = props.data || {}
  return !!(
    data.src &&
    !data.depthResultTaskId &&
    data.settings?.mode !== 'video' &&
    !data.genTaskId &&
    !data.genRequestId &&
    !data.genAppliedTaskId
  )
})

const wrapStyle = computed(() =>
  ({ aspectRatio: videoAspect.value || mediaAspect(headerDimensions.value) })
)
</script>

<template>
  <div
    :class="['canvas-node', 'video-node', { selected, 'depth-pending': depthPending }]"
    @mouseenter="onVideoEnter"
    @mouseleave="onVideoLeave"
  >
    <Handle v-if="showTargetHandle || depthPending" id="tl" type="target" :connectable="!depthPending" :position="Position.Left" />
    <NodeAddButton v-if="showTargetHandle && !depthPending" :id="id" :source-type="type" side="left" />

    <NodeHeader
      :id="id"
      :label="data.label || '视频节点'"
      :current-type="type"
      :cost-points="Number(data.costPoints) || 0"
      :dimensions="headerDimensions"
      :generating="isGenerating"
      :gen-error="genError"
      :has-result="!!data.src"
      :deletable="!isLegacyVideoWithoutHistory"
    >
      <NodeGenerationHistory v-if="!depthPending" :id="id" kind="video" :data="data" :busy="isUploading" />
    </NodeHeader>
    <span v-if="isAgentSource" class="agent-tag">Agent</span>

    <div
      class="node-body vid-body"
      :aria-busy="isUploading || isGenerating || depthWorking"
    >
      <ReplaceMediaMenu
        v-if="
          selected && !depthPending &&
          !isUploading &&
          !isGenerating &&
          (!genError || (hasVideo && !data.genTaskId && !data.genRequestId))
        "
        label="替换视频"
        source-menu
        @upload="triggerLocalUpload"
        @library="openLibrary"
      />
      <MediaSourceDialog
        v-if="sourceOpen"
        v-model:open="sourceOpen"
        library-only
        :busy="isUploading"
        :kinds="['video']"
        :max-count="1"
        :upload-max-size="0"
        :project-id="String(route.query.projectId || '')"
        @local="fileInputRef?.click()"
        @select="selectLibraryAssets"
      />
      <input
        ref="fileInputRef"
        type="file"
        class="hidden-file"
        :accept="VIDEO_ACCEPT"
        @change="onLocalFileChange"
      />

      <template v-if="depthPending">
        <NodeGenLoading v-if="depthWorking && !data.depthError" title="生成中…" :hint="depthHint" />
        <div v-else class="vid-placeholder" role="status">
          <span class="ph-icon" aria-hidden="true">▶</span>
          <span class="ph-hint">{{ data.depthError || (data.depthState === 'FAILED' ? '提取失败' : '请在下方确认提取') }}</span>
          <button v-if="(data.depthState === 'FAILED' || data.depthError) && store.canEditNode(id)"
            class="depth-retry nodrag nopan" @click.stop="depthPanelRef?.openSettings()">
            {{ data.depthTaskId && data.depthState !== 'FAILED' ? '查看状态' : '核对并重试' }}
          </button>
        </div>
      </template>
      <NodeGenLoading v-else-if="isUploading" title="视频上传中…" hint="正在读取并上传素材，请稍候" />

      <template v-else-if="isGenerating">
        <NodeGenLoading hint="AI 生成结果将显示于此" />
      </template>

      <template v-else-if="hasVideo">
        <div ref="playerRef" class="vid-wrap" :style="wrapStyle">
          <video
            :key="data.src"
            ref="videoRef"
            :src="data.src"

            class="node-video nodrag nopan nowheel"
            :muted="muted"
            playsinline
            :preload="nearViewport && !coverVisible ? 'metadata' : 'none'"
            @loadedmetadata="onVideoMeta"
            @loadeddata="syncVideoDuration($event.target); paintPausedFrame($event.target)"
            @durationchange="syncVideoDuration($event.target)"
            @play="onVideoPlay"
            @ended="onVideoEnded"
            @pause="playing = false"
            @timeupdate="currentTime = $event.target.currentTime; syncVideoDuration($event.target)"
            @volumechange="muted = $event.target.muted"
          />
          <img
            v-if="coverVisible && data.poster"
            :src="data.poster"
            loading="lazy" decoding="async"
            class="node-poster nodrag nopan nowheel"
            alt=""
            referrerpolicy="no-referrer"
            @click="onVideoEnter"
            @error="coverVisible = false"
          />
          <div class="vid-controls nodrag nopan" @pointerdown.stop>
            <button type="button" class="overlay-btn overlay-btn-del" aria-label="移除视频" title="移除视频" @click.stop="clearVideo"><DeleteOutlined /></button>
            <button type="button" class="overlay-btn fullscreen-exit" aria-label="退出全屏" @click.stop="toggleFullscreen">✕ 退出全屏</button>
          </div>
          <div v-show="previewActive" class="player-controls nodrag nopan nowheel" @pointerdown.stop @click.stop @dblclick.stop>
            <button type="button" :aria-label="playing ? '暂停' : '播放'" @click="togglePlayback">{{ playing ? '❚❚' : '▶' }}</button>
            <span>{{ formatVideoTime(currentTime) }}</span>
            <div class="player-progress">
              <progress :value="currentTime" :max="playbackDuration || 1" aria-hidden="true" />
              <input type="range" aria-label="播放进度" min="0" :max="playbackDuration" step="0.1"
                :value="currentTime" :disabled="!playbackDuration" @input="seekVideo" />
            </div>
            <span>{{ playbackDuration ? formatVideoTime(playbackDuration) : '--:--' }}</span>
            <button type="button" :aria-label="muted ? '取消静音' : '静音'" @click="toggleMute">{{ muted ? '静音' : '声音' }}</button>
            <button type="button" aria-label="切换全屏" @click="toggleFullscreen">⛶</button>
          </div>
        </div>
        <p v-if="genError" class="legacy-task-error" role="status">{{ genError }}</p>
      </template>

      <template v-else-if="data.uploadError || genError">
        <div
          class="vid-placeholder vid-error-state"
          :class="{ 'vid-wait-state': data.genWaitTimedOut }"
          role="status"
        >
          <span class="gen-error-text">{{ genError || data.uploadError }}</span>
        </div>
      </template>

      <template v-else-if="showMultiGenPlaceholder">
        <div class="vid-placeholder vid-multi-gen">
          <div class="multi-gen-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect
                x="2"
                y="5"
                width="20"
                height="14"
                rx="2"
                stroke="currentColor"
                stroke-width="1.5"
              />
              <path d="M10 9.5l5 3-5 3V9.5z" fill="currentColor" />
            </svg>
          </div>
          <div class="multi-gen-count">×{{ genCount }}</div>
        </div>
      </template>

      <template v-else>
        <div class="vid-placeholder">
          <span class="ph-icon">{{ isGenMode ? '✦' : '▶' }}</span>
          <span class="ph-hint">{{
            isGenMode ? 'AI 生成结果将显示于此' : '点击右上角上传视频'
          }}</span>
        </div>
      </template>
    </div>

    <VideoDepthPanel ref="depthPanelRef" v-if="depthPending" :target-id="id"
      :project-id="route.query.projectId" :readonly="!store.canEditNode(id)" :save-canvas="saveCanvas" />

    <Handle v-if="!depthPending" id="sr" type="source" :position="Position.Right" />
    <NodeAddButton v-if="!depthPending" :id="id" :source-type="type" />
  </div>
</template>

<style lang="scss" scoped>
.video-node {
  width: 244px;
  position: relative;
}
.depth-retry {
  padding: 6px 12px;
  border: 1px solid $border-default;
  border-radius: $radius-sm;
  background: $bg-surface;
  color: $text-primary;
  cursor: pointer;
}
.depth-pending {
  .vid-placeholder { background: $bg-surface; border: 1px solid $border-default; }
  :deep(.node-gen-loading) {
    background: $bg-surface;
    border: 1px solid $border-default;
    animation: none;
  }
  :deep(.node-gen-title) { color: $text-primary; text-shadow: none; }
}
.hidden-file {
  display: none;
}
.legacy-task-error {
  margin: 0;
  padding: 8px;
  color: #d7bc7b;
  font-size: 12px;
  overflow-wrap: anywhere;
}
.agent-tag {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 3;
  padding: 2px 6px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.02em;
  background: rgba($bg-surface, 0.9);
  color: $text-primary;
}

.vid-body {
  padding: 0 !important;
  overflow: hidden;
  border-radius: 0 0 10px 10px;
  position: relative;
}

.vid-wrap {
  position: relative;
  width: 100%;
  line-height: 0;
  background: #111110;
  aspect-ratio: 16 / 9;
  max-height: 260px;

  &:hover .vid-controls {
    opacity: 1;
  }
}

.node-video {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
  background: #111110;
  // Custom controls keep the browser's double-click fullscreen handler out of the canvas.
  pointer-events: none;
}

.player-controls {
  position: absolute;
  inset: auto 0 0;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  background: rgba($bg-deep, 0.85);
  color: $text-primary;
  font-size: 10px;
  line-height: 1.4;

  button {
    padding: 2px;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
    font: inherit;
  }
  span { white-space: nowrap; }

}

.player-progress {
  position: relative;
  flex: 1;
  min-width: 20px;
  height: 18px;
  progress {
    position: absolute;
    inset: calc(50% - 1px) 0 auto;
    appearance: none;
    display: block;
    width: 100%;
    height: 2px;
    border: 0;
    border-radius: 1px;
    overflow: hidden;
    background: rgba($text-primary, 0.3);
    color: $text-primary;
    pointer-events: none;
    &::-webkit-progress-bar { background: rgba($text-primary, 0.3); }
    &::-webkit-progress-value { background: $text-primary; }
    &::-moz-progress-bar { background: $text-primary; }
  }
  input {
    position: absolute;
    inset: 0;
    appearance: none;
    width: 100%;
    height: 100%;
    margin: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    &::-webkit-slider-runnable-track { height: 2px; background: transparent; }
    &::-webkit-slider-thumb { appearance: none; width: 6px; height: 6px; margin-top: -2px; border: 0; border-radius: 50%; background: $text-primary; }
    &::-moz-range-track { height: 2px; background: transparent; }
    &::-moz-range-progress { height: 2px; background: transparent; }
    &::-moz-range-thumb { width: 6px; height: 6px; border: 0; border-radius: 50%; background: $text-primary; }
    &:focus-visible { outline: 1px solid $accent-primary; outline-offset: 2px; border-radius: 2px; }
    &:disabled { cursor: default; opacity: 0.5; }
  }
}

.vid-wrap:fullscreen {
  width: 100%;
  height: 100%;
  max-height: none;
  aspect-ratio: auto;
  .vid-controls { opacity: 1; top: 16px; right: 16px; }
  .overlay-btn-del { display: none; }
  .fullscreen-exit { display: inline-flex; min-height: 36px; align-items: center; padding: 8px 12px; font-size: 14px; }
}

.node-poster {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #111110;
  cursor: pointer;
  z-index: 1;
}

.vid-controls {
  position: absolute;
  top: 6px;
  right: 6px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.15s;
  z-index: 2;
}

.fullscreen-exit { display: none; }

.overlay-btn {
  background: rgba(0, 0, 0, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: $radius-sm;
  color: #fff;
  font-size: 12px;
  padding: 4px 8px;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.12s;

  &:hover {
    background: rgba(0, 0, 0, 0.85);
  }
  &-del:hover {
    background: rgba(255, 50, 50, 0.7) !important;
  }
}

.file-badge {
  padding: 4px 10px;
  background: rgba($accent-green, 0.08);
  border-top: 1px solid rgba($accent-green, 0.15);
  font-size: 12px;
  color: $accent-green;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vid-placeholder {
  height: 120px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: #111110;
  border: 2px dashed $border-default;
  border-radius: 0 0 10px 10px;
  cursor: pointer;
  transition: border-color 0.15s;

  &:hover {
    border-color: rgba($accent-primary, 0.35);
  }
}

.ph-icon {
  font-size: 22px;
  opacity: 0.3;
}
.ph-hint {
  font-size: 12px;
  color: $text-dim;
}

.vid-multi-gen {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba($accent-primary, 0.22);
  cursor: default;
}

.multi-gen-icon {
  width: 36px;
  height: 36px;
  color: $accent-text;

  svg {
    width: 100%;
    height: 100%;
    display: block;
  }
}

.multi-gen-count {
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.55);
  letter-spacing: 0.02em;
}

.vid-error-state {
  border-style: solid;
  background: $bg-surface;
  cursor: default;
}
.gen-error-text {
  color: #ff6b6b;
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
  padding: 0 16px;
  word-break: break-word;
}
.vid-wait-state .gen-error-text {
  color: #d7bc7b;
}
</style>
