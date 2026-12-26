<template>
  <div
    v-if="mode === 'original'"
    class="image-card image-card--original"
  >
    <div
      class="image-card__wrap image-card__wrap--original"
      :class="collageClass"
      @click="emit('previewOriginal', 0)"
    >
      <template v-if="displayUrls.length === 1">
        <img v-lazy="displayUrls[0]" alt="原图" class="image-card__original-img" />
      </template>

      <template v-else-if="displayUrls.length === 2">
        <img
          v-for="(url, index) in displayUrls"
          :key="index"
          v-lazy="url"
          alt="原图"
          class="image-card__original-img"
          @click.stop="emit('previewOriginal', index)"
        />
      </template>

      <template v-else-if="displayUrls.length >= 3">
        <div class="image-card__original-main" @click.stop="emit('previewOriginal', 0)">
          <img v-lazy="displayUrls[0]" alt="原图" class="image-card__original-img" />
        </div>
        <div class="image-card__original-side">
          <img
            v-lazy="displayUrls[1]"
            alt="原图"
            class="image-card__original-img"
            @click.stop="emit('previewOriginal', 1)"
          />
          <img
            v-lazy="displayUrls[2]"
            alt="原图"
            class="image-card__original-img"
            @click.stop="emit('previewOriginal', 2)"
          />
        </div>
      </template>

    </div>
    <div class="image-card__caption"><span class="image-card__label">原图</span></div>
  </div>

  <div
    v-else-if="image"
    class="image-card"
  >
    <div class="image-card__wrap" :aria-busy="showGeneratingState">
      <div v-if="showGeneratingState" class="image-card__status">
        <GenerationLoading />
      </div>

      <img
        v-else-if="image.picUrl"
        v-lazy="cosThumbnail(image.picUrl)"
        :alt="image.label"
        class="image-card__img"
        @click="emit('preview', image)"
      />

      <div v-else-if="isFailed" class="image-card__status image-card__status--error">
        <span>{{ image.errorMessage || '生成失败，请重试' }}</span>
      </div>

      <div v-else class="image-card__status">
        <span>结果暂不可用</span>
      </div>

    </div>
    <div class="image-card__caption">
      <span class="image-card__label" :title="image.label">{{ image.label }}</span>
      <div v-if="showActions" class="image-card__tools">
        <Button v-if="image.picUrl" type="text" title="下载" aria-label="下载" @click="emit('download', image)">
          <template #icon><DownloadOutlined /></template>
        </Button>
        <Button type="text" danger title="删除" aria-label="删除图片" :disabled="deleting" @click="emit('remove', image)">
          <template #icon><DeleteOutlined /></template>
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { cosThumbnail } from '@/lib/image-assets'
import { Button } from 'ant-design-vue'
import { computed } from 'vue'
import GenerationLoading from '@/components/ui/GenerationLoading.vue'
import { DownloadOutlined, DeleteOutlined } from '@ant-design/icons-vue'
import { DETAIL_STATUS_FAILED, DETAIL_STATUS_SUCCESS } from '../utils/constants'
import type { SaleorImageItem } from '../utils/types'

const props = withDefaults(
  defineProps<{
    image?: SaleorImageItem
    originalUrls?: string[]
    mode?: 'generated' | 'original'
    deleting?: boolean
  }>(),
  { mode: 'generated', deleting: false, originalUrls: () => [] }
)

const emit = defineEmits<{
  download: [image: SaleorImageItem]
  remove: [image: SaleorImageItem]
  preview: [image: SaleorImageItem]
  previewOriginal: [index: number]
}>()


const displayUrls = computed(() => (props.originalUrls ?? []).slice(0, 3).map(cosThumbnail))
const collageClass = computed(() => {
  const count = displayUrls.value.length
  if (count <= 1) {
    return 'image-card__wrap--original-1'
  }
  if (count === 2) {
    return 'image-card__wrap--original-2'
  }
  return 'image-card__wrap--original-3'
})

const isGenerating = computed(() => props.image != null && props.image.status !== DETAIL_STATUS_SUCCESS && props.image.status !== DETAIL_STATUS_FAILED)
const isFailed = computed(() => props.image?.status === DETAIL_STATUS_FAILED)
const showGeneratingState = computed(() => isGenerating.value)
const showActions = computed(() => !isGenerating.value)
</script>

<style scoped lang="scss">
.image-card {
  min-width: 0;
  &__wrap {
    position: relative;
    aspect-ratio: var(--product-set-ratio, 1 / 1);
    overflow: hidden;
    border-radius: 10px;
    background: var(--color-surface-2);

    &--original {
      display: flex;
      background: var(--color-surface-0);
      cursor: pointer;
    }

    &--original-1 {
      .image-card__original-img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
    }

    &--original-2 {
      .image-card__original-img {
        width: 50%;
        height: 100%;
        object-fit: contain;
      }
    }

    &--original-3 {
      .image-card__original-main {
        width: 50%;
        height: 100%;
        overflow: hidden;
        flex-shrink: 0;

        .image-card__original-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
      }

      .image-card__original-side {
        display: flex;
        width: 50%;
        height: 100%;
        flex-direction: column;
        overflow: hidden;
      }

      .image-card__original-side .image-card__original-img {
        width: 100%;
        flex: 1;
        min-height: 0;
        object-fit: contain;
      }
    }
  }

  &__original-img {
    display: block;
    object-fit: contain;
  }

  &__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    cursor: pointer;
  }

  &__status {
    display: flex;
    height: 100%;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px;
    font-size: 12px;
    color: var(--color-ink-secondary);

    &--error {
      color: var(--color-blossom-pink);
    }
  }

  &__caption {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-top: 6px;
    min-height: 32px;
    font-size: 13px;
    color: var(--color-ink-secondary);
  }

  &__tools {
    display: flex;
    flex-shrink: 0;
  }

  &__label {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}
</style>
