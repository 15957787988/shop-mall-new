<template>
  <nav class="translation-guide" aria-label="视频翻译使用指南">
    <router-link
      :to="translationGuidePath + (path === translationPath ? '#voice-faq' : '#screen-faq')"
    >
      使用指南 <ArrowRightOutlined />
    </router-link>
  </nav>
</template>

<script setup lang="ts">
import { ArrowRightOutlined } from '@ant-design/icons-vue'
import { screenTextPath, translationGuidePath, translationPath } from '@/lib/sitePages'
interface Props {
  path: typeof translationPath | typeof screenTextPath
}
defineProps<Props>()
</script>

<style scoped lang="scss">
.translation-guide {
  margin-block: 20px;
  a {
    color: var(--color-workbench-blue);
    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
