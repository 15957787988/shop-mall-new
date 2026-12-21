<template>
  <section class="translation-guide" aria-label="视频翻译常见问题">
    <Button v-if="!isLoggedIn" type="primary" size="large" @click="openLogin"
      >登录后翻译视频</Button
    >
    <nav class="translation-guide__cases" aria-label="商品视频翻译指南">
      <router-link v-for="link in translationGuideLinks" :key="link.href" :to="link.href">
        {{ link.label }}
      </router-link>
    </nav>
    <div v-for="item in publicPages[path].guide" :key="item.question">
      <h2>{{ item.question }}</h2>
      <p>{{ item.answer }}</p>
    </div>
    <router-link v-if="path === translationPath" :to="screenTextPath">
      批量翻译画面文字，保留原声 <ArrowRightOutlined />
    </router-link>
    <router-link v-else :to="translationPath">
      用 AI 视频翻译生成字幕与配音 <ArrowRightOutlined />
    </router-link>
  </section>
</template>

<script setup lang="ts">
import { Button } from 'ant-design-vue'
import { useAuth } from '@/composables/useAuth'
import { ArrowRightOutlined } from '@ant-design/icons-vue'
import {
  publicPages,
  screenTextPath,
  translationGuideLinks,
  translationPath,
} from '@/lib/sitePages'

interface Props {
  path: typeof translationPath | typeof screenTextPath
}
defineProps<Props>()
const { isLoggedIn, openLogin } = useAuth()
</script>

<style scoped lang="scss">
.translation-guide {
  width: min(100%, 680px);
  text-align: start;
  line-height: 1.75;
  font-size: 14px;

  &__cases {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px 20px;
    margin-bottom: 20px;
    text-align: center;
  }
  .ant-btn {
    display: block;
    margin: 0 auto 28px;
  }
  div {
    padding-block: 16px;
    border-top: 1px solid var(--color-border-whisper);
  }
  h2 {
    margin: 0 0 4px;
    font-weight: 600;
    font-size: 16px;
  }
  p {
    margin: 0;
    color: var(--color-ink-secondary);
  }
  a {
    color: var(--color-workbench-blue);
    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
