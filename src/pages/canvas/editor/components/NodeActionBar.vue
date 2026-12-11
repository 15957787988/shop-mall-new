<script setup>
import { ref, computed, watch, inject, nextTick, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { FileTextOutlined, LoadingOutlined } from '@ant-design/icons-vue'
import { createReplicatePromptTask, getReplicatePromptTask } from '@/service/api/video-remix'
import { Download, View, FullScreen } from '../../shims/icons'
import { storeToRefs } from 'pinia'
import { useVueFlow } from '@vue-flow/core'
import { useFlowStore } from '../../stores/flowStore'
import { useMessage } from '../../shims/message'
import useDownloader from '../../shims/download'
import { downloadVideo } from '../../shims/download'
import { useCanvasVideo } from '../../composables/useCanvasVideo'
import { applyPlaybackPosition } from '../../utils/canvasPlayback'
import { VIDEO_DEPTH_SAVE, isDepthPendingNode } from '../../utils/videoDepth'

const props = defineProps({ readonly: Boolean })
const store = useFlowStore()
const message = useMessage()
const route = useRoute()
let disposed = false
onBeforeUnmount(() => {
  disposed = true
})
const { nodes, edges, activePanelNodeId } = storeToRefs(store)
const { findNode, getViewport, onViewportChange, getNodes } = useVueFlow()
const reversingNodes = ref(new Set())
const saveCanvas = inject(VIDEO_DEPTH_SAVE, null)
let promptPolling = false
let promptTimer
async function pollReversePrompts() {
  if (disposed || props.readonly || promptPolling) return
  promptPolling = true
  const projectId = route.query.projectId
  try {
    const pending = nodes.value.filter(
      (n) => n.data?.reversePromptKey && ['QUEUED', 'STARTED'].includes(n.data.reversePromptState)
    )
    if (!pending.length || !saveCanvas || !(await saveCanvas())) return
    for (const node of pending) {
      if (disposed || route.query.projectId !== projectId) return
      try {
        let task
        try {
          task = await getReplicatePromptTask(node.data.reversePromptKey)
        } catch (error) {
          if (Number(error?.code ?? error?.status) !== 404) throw error
          task = await createReplicatePromptTask(
            { videoUrl: node.data.reversePromptVideoUrl, replacements: [] },
            node.data.reversePromptKey
          )
        }
        if (disposed || props.readonly || route.query.projectId !== projectId) return
        const current = nodes.value.find((n) => n.id === node.id)
        if (!current || current.data.reversePromptKey !== node.data.reversePromptKey) continue
        const done = task.status === 'SUCCESS'
        if (current.data.reversePromptState === task.status && !done) continue
        const patch = {
          reversePromptState: task.status,
          generating: ['QUEUED', 'STARTED'].includes(task.status),
          genError: task.errorMessage || '',
        }
        // Do not overwrite text edited by the user while analysis was running.
        if (done && !current.data.content?.trim()) {
          patch.content = task.content || ''
          patch.outputValue = task.content || ''
        }
        store.updateNodeData(node.id, patch, getNodes.value)
        await nextTick()
        await saveCanvas?.()
      } catch (error) {
        if (disposed || props.readonly || route.query.projectId !== projectId) return
        if ([400, 409].includes(Number(error?.code))) {
          store.updateNodeData(
            node.id,
            { reversePromptState: 'FAILED', generating: false, genError: error.message },
            getNodes.value
          )
          await saveCanvas?.()
        }
        // Query/network failures do not mean the backend task failed. Retry next poll.
      }
    }
  } finally {
    promptPolling = false
  }
}
watch(
  () =>
    nodes.value
      .map((n) => `${n.id}:${n.data?.reversePromptKey || ''}:${n.data?.reversePromptState || ''}`)
      .join('|'),
  () => {
    clearTimeout(promptTimer)
    promptTimer = setTimeout(pollReversePrompts, 100)
  },
  { immediate: true }
)
const promptInterval = setInterval(pollReversePrompts, 5000)
onBeforeUnmount(() => {
  clearTimeout(promptTimer)
  clearInterval(promptInterval)
})
const imageDownloader = useDownloader()

const previewVisible = ref(false)
const previewKind = ref('image')
const previewUrl = ref('')
const previewVideo = ref(null)
const playback = useCanvasVideo(previewVideo)
let previewPosition = null
let previewNodeId = null
let previewPositionReady = false
const viewportTick = ref(0)
const downloading = ref(false)

const expandVisible = ref(false)
const expandContent = ref('')
const expandNodeId = ref(null)

onViewportChange(() => {
  viewportTick.value++
})
watch(
  nodes,
  () => {
    viewportTick.value++
  },
  { deep: true }
)
watch(activePanelNodeId, () => {
  viewportTick.value++
})

function isMediaType(type) {
  return type?.includes('image') || type?.includes('video')
}

const activeNode = computed(() => {
  const id = activePanelNodeId.value
  if (!id) return null
  return nodes.value.find((node) => node.id === id) ?? null
})

const mediaNode = computed(() => {
  const n = activeNode.value
  if (!n || !isMediaType(n.type)) return null
  return n
})

const textNode = computed(() => {
  const n = activeNode.value
  if (!n || n.type !== 'textNode') return null
  return n
})

const barNode = computed(() => mediaNode.value || textNode.value)

function canvasWrapRect() {
  return document.querySelector('.canvas-wrap')?.getBoundingClientRect() ?? { left: 0, top: 0 }
}

const BAR_GAP = 44

const barStyle = computed(() => {
  void viewportTick.value
  const node = barNode.value
  if (!node) return { display: 'none' }
  const live = findNode(node.id) ?? node
  const { x: vpX, y: vpY, zoom } = getViewport()
  const bounds = canvasWrapRect()
  const width = live.dimensions?.width || parseFloat(live.style?.width) || 320
  return {
    top: `${bounds.top + live.position.y * zoom + vpY}px`,
    left: `${bounds.left + (live.position.x + width / 2) * zoom + vpX}px`,
    transform: `scale(${zoom}) translate(-50%, -${BAR_GAP}px)`,
    transformOrigin: 'top left',
  }
})

const isVideo = computed(() => mediaNode.value?.type?.includes('video'))
const hasMedia = computed(() => !!mediaNode.value?.data?.src)
const reversing = computed(
  () =>
    reversingNodes.value.has(mediaNode.value?.id) ||
    edges.value.some(
      (e) =>
        e.source === mediaNode.value?.id &&
        nodes.value.some(
          (n) => n.id === e.target && ['QUEUED', 'STARTED'].includes(n.data?.reversePromptState)
        )
    )
)

const NODE_GAP = 24
const TEXT_NODE_W = 240
const TEXT_NODE_H = 160

function overlapsRect(ax, ay, aw, ah, bx, by, bw, bh) {
  return (
    ax < bx + bw + NODE_GAP &&
    ax + aw + NODE_GAP > bx &&
    ay < by + bh + NODE_GAP &&
    ay + ah + NODE_GAP > by
  )
}

function findFreePosition(startX, startY, newW, newH) {
  const all = getNodes.value
  let y = startY
  for (let i = 0; i < 20; i++) {
    const blocked = all.some((n) => {
      const nw = n.dimensions?.width || parseFloat(n.style?.width) || 220
      const nh = n.dimensions?.height || parseFloat(n.style?.height) || 160
      return overlapsRect(startX, y, newW, newH, n.position.x, n.position.y, nw, nh)
    })
    if (!blocked) return { x: startX, y }
    y += newH + NODE_GAP
  }
  return { x: startX, y: startY }
}

function getOutputBaseY(sourceId) {
  const outputNodes = edges.value
    .filter((e) => e.source === sourceId && e.data?.role === 'generation-output')
    .map((e) => getNodes.value.find((n) => n.id === e.target))
    .filter(Boolean)
  if (!outputNodes.length) return null
  return Math.max(
    ...outputNodes.map(
      (n) => n.position.y + (n.dimensions?.height || parseFloat(n.style?.height) || 160) + NODE_GAP
    )
  )
}

async function reverseVideoPrompt() {
  const source = mediaNode.value
  if (props.readonly || !isVideo.value || !source?.data?.src || reversing.value) return
  const id = source.id
  const videoUrl = source.data.src
  const projectId = route.query.projectId

  const live = findNode(id) ?? source
  const width = live.dimensions?.width || parseFloat(live.style?.width) || 320
  const baseY = getOutputBaseY(id)
  const pos = findFreePosition(
    live.position.x + width + 80,
    baseY ?? live.position.y,
    TEXT_NODE_W,
    TEXT_NODE_H
  )
  const result = store.addNodeOfType('textNode', pos, getNodes.value)
  if (!result) {
    message.error('无法创建文本节点，请检查画布编辑权限')
    return
  }
  const reverseKey = crypto.randomUUID()
  store.updateNodeData(
    result.id,
    {
      label: '视频反推提示词',
      content: '',
      outputValue: '',
      generating: true,
      reversePromptKey: reverseKey,
      reversePromptVideoUrl: videoUrl,
      reversePromptState: 'QUEUED',
      genError: '',
    },
    getNodes.value
  )
  store.addEdge({
    id: `reverse-prompt-${result.id}`,
    source: id,
    target: result.id,
    sourceHandle: 'sr',
    targetHandle: 'tl',
    data: { role: 'generation-output' },
  })

  reversingNodes.value.add(id)
  try {
    if (!saveCanvas || !(await saveCanvas())) throw new Error('画布未保存，尚未提交反推')
    if (disposed || route.query.projectId !== projectId) return
    await createReplicatePromptTask({ videoUrl, replacements: [] }, reverseKey)
    message.success('已提交！')
    void pollReversePrompts()
  } catch (error) {
    if (!disposed && route.query.projectId === projectId) {
      message.error(error?.message || '提交暂未确认，将自动查询恢复，请勿重复提交')
    }
  } finally {
    reversingNodes.value.delete(id)
  }
}

const textCharCount = computed(() => (textNode.value?.data?.content || '').length)

function deleteNode() {
  const node = barNode.value
  if (!node) return
  store.confirmRemoveNodeById(node.id)
}

function openPreview() {
  const src = mediaNode.value?.data?.src
  if (!src) return
  previewKind.value = isVideo.value ? 'video' : 'image'
  previewUrl.value = src
  previewNodeId = mediaNode.value.id
  previewPositionReady = false
  if (isVideo.value) {
    previewPosition = playback?.positionFor(src, previewNodeId)
    playback?.pauseAll()
  }
  previewVisible.value = true
}

function restorePreviewPosition(event) {
  if (!previewVideo.value || previewNodeId === null || event.target !== previewVideo.value) return
  applyPlaybackPosition(previewVideo.value, previewPosition)
  previewPositionReady = true
}

function closePreview() {
  if (previewVideo.value) {
    previewVideo.value.pause()
    // 元数据可用不等于快照已恢复，关闭不能把默认的零进度覆盖回节点。
    if (previewPositionReady) playback?.syncPosition(previewVideo.value, previewNodeId)
  }
  previewPosition = null
  previewNodeId = null
  previewPositionReady = false
}

async function doDownload() {
  const node = mediaNode.value
  const src = node?.data?.src
  if (!src) return
  const prompt = node.data?.fileName || node.data?.label || node.data?.prompt || ''
  if (isVideo.value) {
    // 对齐 VideoList
    if (downloading.value) {
      message.warning('正在下载中，请稍后')
      return
    }
    downloading.value = true
    const fileName = `${String(prompt || 'video')
      .replace(/[\\/:*?"<>|]/g, '_')
      .slice(0, 100)}.mp4`
    void downloadVideo(src, fileName)
      .then((result) => {
        if (result === 'fallback') {
          // message.warning('直链下载失败，已在新窗口打开视频链接，请手动保存')
        } else if (result === 'failed') {
          message.error('下载失败，请检查浏览器是否拦截弹窗后重试')
        }
      })
      .finally(() => {
        downloading.value = false
      })
    return
  }
  // 对齐 ImageList：useDownloader().download({ picUrl, prompt })
  await imageDownloader.download({ picUrl: src, prompt: prompt || 'image' })
}

function openExpand() {
  const node = textNode.value
  if (!node) return
  expandNodeId.value = node.id
  expandContent.value = node.data?.content || ''
  expandVisible.value = true
}

function saveExpand() {
  if (props.readonly) return
  const id = expandNodeId.value
  if (!id) return
  store.updateNodeData(
    id,
    { content: expandContent.value, outputValue: expandContent.value },
    getNodes.value
  )
  expandNodeId.value = null
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="barNode && !isDepthPendingNode(barNode) && !textNode?.data?.generating"
      class="node-action-bar"
      :style="barStyle"
      @mousedown.stop
      @click.stop
    >
      <template v-if="textNode">
        <span class="nab-meta">{{ textCharCount }} 字</span>
        <button class="nab-btn nab-btn-primary" title="查看文本" @click="openExpand">
          <FullScreen class="nab-icon" aria-hidden="true" />{{ readonly ? '查看' : '展开' }}
        </button>
      </template>
      <template v-else>
        <button
          v-if="isVideo && !readonly"
          class="nab-btn"
          :disabled="!hasMedia || reversing"
          :aria-busy="reversing"
          @click="reverseVideoPrompt"
        >
          <LoadingOutlined v-if="reversing" spin class="nab-icon" aria-hidden="true" />
          <FileTextOutlined v-else class="nab-icon" aria-hidden="true" />
          {{ reversing ? '反推中…' : '反推提示词' }}
        </button>
        <!-- <button class="nab-btn nab-btn-danger" title="删除节点" @click="deleteNode">🗑 删除</button> -->
        <button class="nab-btn" title="下载" :disabled="!hasMedia" @click="doDownload">
          <Download class="nab-icon" aria-hidden="true" />下载
        </button>
        <button class="nab-btn" title="预览" :disabled="!hasMedia" @click="openPreview">
          <View class="nab-icon" aria-hidden="true" />预览
        </button>
      </template>
    </div>

    <a-modal
      v-model:open="previewVisible"
      :title="isVideo ? '视频预览' : '图片预览'"
      width="720px"
      :footer="null"
      destroy-on-close
      class="canvas-preview-dialog"
      @cancel="closePreview"
    >
      <video
        v-if="previewKind === 'video'"
        ref="previewVideo"
        :src="previewUrl"
        controls
        autoplay
        class="preview-media"
        @loadedmetadata="restorePreviewPosition"
      />
      <img v-else :src="previewUrl" alt="预览" class="preview-media" referrerpolicy="no-referrer" />
    </a-modal>

    <a-modal
      v-model:open="expandVisible"
      title="编辑文本内容"
      width="720px"
      :footer="null"
      destroy-on-close
      class="text-expand-dialog"
      @cancel="saveExpand"
    >
      <p class="expand-hint">关闭窗口时会自动保存到当前文本节点</p>
      <textarea
        v-model="expandContent"
        :readonly="readonly"
        class="expand-editor"
        placeholder="输入内容..."
        @keydown.stop
        @mousedown.stop
      />
    </a-modal>
  </Teleport>
</template>

<style lang="scss" scoped>
.node-action-bar {
  position: fixed;
  width: max-content;
  z-index: 200;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  background: $bg-surface;
  border: 1px solid $border-default;
  border-radius: $radius-lg;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(12px);
}

.nab-meta {
  padding: 0 6px;
  font-size: 12px;
  color: $text-secondary;
  white-space: nowrap;
}

.nab-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.nab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid $border-default;
  border-radius: $radius-sm;
  color: $text-secondary;
  font-size: 12px;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
  transition: background 0.12s, color 0.12s;

  &:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.1);
    color: $text-primary;
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  &-primary {
    border-color: rgba($accent-primary, 0.4);
    color: $accent-text;
    &:hover:not(:disabled) {
      background: rgba($accent-primary, 0.12);
    }
  }

  &-danger:hover:not(:disabled) {
    color: #ff4d4d;
    border-color: rgba(#ff4d4d, 0.4);
    background: rgba(#ff4d4d, 0.1);
  }
}

.preview-media {
  width: 100%;
  max-height: 70vh;
  object-fit: contain;
  display: block;
  background: #000;
  border-radius: $radius-md;
}
</style>

<style lang="scss">
.text-expand-dialog {
  .el-dialog__body {
    padding-top: 8px;
  }

  .expand-hint {
    margin: 0 0 10px;
    font-size: 12px;
    color: $text-faint;
  }

  .expand-editor {
    display: block;
    width: 100%;
    height: min(60vh, 520px);
    box-sizing: border-box;
    padding: 12px 14px;
    background: #000;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    color: #fff;
    font-size: 16px;
    font-weight: 500;
    line-height: 1.7;
    font-family: inherit;
    resize: none;
    outline: none;
    white-space: pre-wrap;
    word-break: break-word;
  }
}
</style>
