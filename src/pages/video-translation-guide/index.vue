<template>
  <PageContainer class-name="translation-article">
    <article>
      <header>
        <router-link :to="translationPath">AI 视频翻译</router-link> / 使用指南
        <h1>{{ page.heading }}</h1>
        <p>{{ page.description }}</p>
      </header>
      <section class="example" aria-labelledby="screen-workflow">
        <h2 id="screen-workflow">{{ screenWorkflow.heading }}</h2>
        <p>{{ screenWorkflow.summary }}</p>
        <ol>
          <li v-for="step in screenWorkflow.steps" :key="step">{{ step }}</li>
        </ol>
        <p>{{ screenWorkflow.caution }}</p>
        <router-link :to="screenTextPath">打开视频画面文字翻译 <ArrowRightOutlined /></router-link>
      </section>
      <section aria-label="根据素材选择工具">
        <div v-for="choice in choices" :key="choice.goal" class="choice">
          <div>
            <h2>{{ choice.goal }}</h2>
            <p>{{ choice.setting }}</p>
          </div>
          <router-link :to="choice.path"
            >{{ publicPages[choice.path].heading }} <ArrowRightOutlined
          /></router-link>
        </div>
      </section>
      <section class="tool-comparison">
        <h2 id="comparison">{{ toolComparison.heading }}</h2>
        <table aria-labelledby="comparison">
          <thead>
            <tr>
              <th scope="col">项目</th>
              <th v-for="path in toolComparison.paths" :key="path" scope="col">
                <router-link :to="path"
                  >{{ publicPages[path].heading }} <ArrowRightOutlined
                /></router-link>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in toolComparison.rows" :key="row.label">
              <th scope="row">{{ row.label }}</th>
              <td>{{ row.voice }}</td>
              <td>{{ row.screen }}</td>
            </tr>
          </tbody>
        </table>
        <router-link to="#billing">按成片时长估算积分 <ArrowRightOutlined /></router-link>
      </section>
      <section v-for="item in comparisons" :key="item.heading" class="example">
        <h2>{{ item.heading }}</h2>
        <p>{{ item.detail }}</p>
        <div class="example-body">
          <div class="preview-pair">
            <figure v-for="video in item.videos" :key="video.code">
              <div class="player">
                <video
                  :src="video.url + '#t=' + item.checks[0].seconds"
                  :aria-label="item.heading + video.name"
                  controls
                  playsinline
                  preload="metadata"
                  @play="pauseOthers"
                />
              </div>
              <figcaption>{{ video.name }}</figcaption>
            </figure>
          </div>
          <div class="checks">
            <p v-for="check in item.checks" :key="check.seconds">
              <Button
                size="small"
                :aria-label="'对照原片与译制版第 ' + check.seconds + ' 秒'"
                @click="seekBoth($event, check.seconds)"
              >
                <AimOutlined /> {{ check.seconds }} 秒
              </Button>
              {{ check.text }}
            </p>
          </div>
        </div>
      </section>
      <section v-for="tool in faqTools" :key="tool.path" class="example" :aria-labelledby="tool.id">
        <h2 :id="tool.id">{{ publicPages[tool.path].heading }}使用指南</h2>
        <div v-for="item in publicPages[tool.path].guide" :key="item.question" class="faq-answer">
          <h3>{{ item.question }}</h3>
          <p>{{ item.answer }}</p>
        </div>
        <router-link :to="tool.path"
          >打开{{ publicPages[tool.path].heading }} <ArrowRightOutlined
        /></router-link>
      </section>
      <p class="note">{{ sampleNote }}</p>
      <h2 id="billing">{{ costExample.heading }}</h2>
      <p>{{ costExample.text }}</p>
      <div class="estimate">
        <div>
          <label for="clip-length">单条成片时长（秒）</label>
          <InputNumber id="clip-length" v-model:value="seconds" :min="0" />
        </div>
        <div>
          <label for="clip-rate">每秒单价（通用积分）</label>
          <InputNumber
            id="clip-rate"
            v-model:value="rate"
            :min="0"
            placeholder="填写对应工具的单价"
          />
        </div>
        <output for="clip-length clip-rate" aria-live="polite">
          <template v-if="milliPoints">
            单条约 {{ milliPoints / 1000 }} 积分<br />
            同单价、同时长的两条成片约 {{ (milliPoints * 2) / 1000 }} 积分
          </template>
          <template v-else>输入大于零的时长和单价即可估算。试算不扣积分。</template>
        </output>
      </div>
      <router-link :to="translationPath">开始 AI 视频翻译 <ArrowRightOutlined /></router-link>
    </article>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, ref, watchPostEffect } from 'vue'
import { useRoute } from 'vue-router'
import { Button, InputNumber } from 'ant-design-vue'
import { ArrowRightOutlined, AimOutlined } from '@ant-design/icons-vue'
import PageContainer from '@/components/ui/PageContainer.vue'
import { publicPages, screenTextPath, translationGuidePath, translationPath } from '@/lib/sitePages'
import { estimateMilliPoints } from '@/lib/translationMedia'
import {
  choices,
  comparisons,
  costExample,
  sampleNote,
  toolComparison,
  screenWorkflow,
} from './content'

const faqTools = [
  { path: translationPath, id: 'voice-faq' },
  { path: screenTextPath, id: 'screen-faq' },
]
const page = publicPages[translationGuidePath]
const seconds = ref<number | undefined>(30)
const rate = ref<number>()
const milliPoints = computed(() => {
  if (!seconds.value || seconds.value <= 0 || !rate.value || rate.value <= 0) {
    return null
  }
  const total = estimateMilliPoints(seconds.value, rate.value)
  return Number.isSafeInteger(total * 2) ? total : null
})

const route = useRoute()
watchPostEffect(() => {
  if (
    route.hash === '#billing' ||
    route.hash === '#comparison' ||
    route.hash === '#voice-faq' ||
    route.hash === '#screen-faq' ||
    route.hash === '#screen-workflow'
  ) {
    document.getElementById(route.hash.slice(1))?.scrollIntoView()
  }
})

function pauseOthers(event: Event) {
  const current = event.target as HTMLVideoElement
  current
    .closest('article')
    ?.querySelectorAll('video')
    .forEach((video) => {
      if (video !== current) {
        video.pause()
      }
    })
}

function seekBoth(event: MouseEvent, seconds: number) {
  const group = (event.currentTarget as HTMLElement).closest('.example-body')
  group?.querySelectorAll('video').forEach((video) => {
    video.pause()
    video.currentTime = seconds
  })
}
</script>

<style scoped lang="scss">
.page-container.translation-article {
  max-width: 1040px;
  padding: clamp(20px, 4vw, 56px) 20px 64px;
  line-height: 1.8;
  color: var(--color-ink-primary);

  a {
    color: var(--color-workbench-blue);
    white-space: nowrap;
    &:hover {
      text-decoration: underline;
    }
  }
  header {
    margin-bottom: 28px;
  }
  h1 {
    font-size: clamp(25px, 3.2vw, 38px);
    line-height: 1.4;
    margin: 18px 0 12px;
  }
  h2 {
    margin: 0 0 6px;
    line-height: 1.5;
    font-size: clamp(18px, 2vw, 23px);
    font-weight: 600;
  }
  p {
    color: var(--color-ink-secondary);
    font-size: 15px;
    margin: 0 0 16px;
  }
  .choice {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 24px;
    align-items: center;
    justify-content: space-between;
    padding: 16px 0;
    border-block-start: 1px solid var(--color-border-whisper);
    h2 {
      font-size: 17px;
    }
    p {
      margin: 0;
    }
  }
  .faq-answer {
    margin-top: 20px;
    h3 {
      font-size: 16px;
      margin-bottom: 6px;
    }
  }
  .tool-comparison,
  .example {
    margin-top: 38px;
  }
  h2[id] {
    scroll-margin-top: 20px;
  }
  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    margin: 12px 0;
    font-size: 15px;
    line-height: 1.65;
    th,
    td {
      padding: 12px clamp(4px, 1.1vw, 14px);
      border-bottom: 1px solid var(--color-border-whisper);
      text-align: start;
      vertical-align: top;
      overflow-wrap: anywhere;
    }
    th:first-child {
      width: 96px;
    }
    @media (max-width: 640px) {
      font-size: 14px;
      th:first-child {
        width: 58px;
      }
    }
    td {
      color: var(--color-ink-secondary);
    }
    a {
      white-space: normal;
    }
  }
  .estimate {
    display: grid;
    grid-template-columns: 1fr 1fr 2fr;
    gap: 16px;
    align-items: center;
    padding: 16px 0;
    border-block: 1px solid var(--color-border-whisper);
    margin-bottom: 20px;
    .ant-input-number {
      width: 100%;
      margin-top: 4px;
    }
    @media (max-width: 760px) {
      grid-template-columns: 1fr;
    }
  }
  .example-body {
    display: grid;
    grid-template-columns: 1.15fr 1fr;
    gap: clamp(18px, 3vw, 36px);
    align-items: center;
    @media (max-width: 800px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .preview-pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    text-align: center;
    figure {
      margin: 0;
    }
    // 两组公开样片都是 3:4。把播放器控制条留在字幕下方。
    .player {
      position: relative;
      padding-top: calc(100% * 4 / 3 + 60px);
    }
    video {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: top;
      border-radius: var(--radius-panel);
      background: var(--color-media-backdrop);
    }
    figcaption {
      margin-top: 6px;
    }
  }
  .checks {
    p {
      color: var(--color-ink-primary);
    }
    .ant-btn {
      margin: 0 4px 4px 0;
      color: var(--color-workbench-blue);
    }
  }
  .note {
    margin: 24px 0 32px;
    font-size: 13px;
  }
}
</style>
