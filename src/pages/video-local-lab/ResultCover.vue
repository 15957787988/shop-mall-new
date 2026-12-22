<template>
  <button type="button" class="translation__cover" :aria-label="'播放' + language + '翻译视频'" @click="emit('play')">
    <video v-if="cover" :src="cover" muted playsinline preload="metadata" @loadedmetadata="paintThumb" @error="clear" />
    <PlayCircleOutlined />
    <span v-if="seconds" class="translation__duration">{{ Number(seconds.toFixed(1)) }}s</span>
    <span class="language">{{ language }}</span>
  </button>
</template>
<script setup lang="ts">
import { ref, onBeforeUnmount, watch } from 'vue'
import { PlayCircleOutlined } from '@ant-design/icons-vue'
import { getCover, playbackUrl, type Job } from './api'

const props = defineProps<{ job: Job; language: string; duration?: number }>()
const emit = defineEmits<{ play: [] }>()
const cover = ref(''), seconds = ref(props.duration || 0)

function clear() {
  if (cover.value.startsWith('blob:')) URL.revokeObjectURL(cover.value)
  cover.value = ''
}
function paintThumb(event: Event) {
  const video = event.target as HTMLVideoElement
  if (Number.isFinite(video.duration)) seconds.value = video.duration
  if (video.duration > 0.1) video.currentTime = 0.1
}
watch(() => props.job, async (job, _, onCleanup) => {
  let disposed = false
  onCleanup(() => { disposed = true })
  clear()
  cover.value = playbackUrl(job) || ''
  if (cover.value) return
  try {
    const data = await getCover(job.id)
    if (!disposed) cover.value = URL.createObjectURL(data)
  } catch { /* 旧视频无法截取封面时仍可点击播放完整视频。 */ }
}, { immediate: true })
onBeforeUnmount(clear)
</script>
<style scoped lang="scss">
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
    object-fit: cover;
    position: absolute;
    inset: 0;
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
.translation__duration, .language {
  position: absolute;
  left: 8px;
  bottom: 8px;
  padding: 4px 8px;
  border-radius: 8px;
  color: var(--color-on-media);
  background: var(--color-media-backdrop);
  font-size: 12px;
}
.language { top: 8px; right: 8px; left: auto; bottom: auto; }
</style>
