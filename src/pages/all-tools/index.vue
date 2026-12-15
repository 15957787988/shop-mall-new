<template>
  <PageContainer class-name="tools-page">
    <header class="tools-heading">
      <h1>电商创作工具</h1>
      <p>从商品图片到带货视频，选择你要完成的任务。</p>
    </header>
    <nav class="tools-shortcuts" aria-label="辅助工具">
      <router-link class="tools-shortcut" :to="promptPath">
        <FormOutlined class="tools-shortcut__icon" aria-hidden="true" />
        <div>
          <strong>商品图提示词<span class="tools-shortcut__badge">免费</span></strong>
          <p>白底主图、场景图、细节图，免登录编写</p>
        </div>
        <ArrowRightOutlined class="tools-shortcut__arrow" aria-hidden="true" />
      </router-link>
      <router-link class="tools-shortcut" to="/media-parser">
        <LinkOutlined class="tools-shortcut__icon" aria-hidden="true" />
        <div>
          <strong>链接解析</strong>
          <p>粘贴抖音、小红书链接，预览并保存素材</p>
        </div>
        <ArrowRightOutlined class="tools-shortcut__arrow" aria-hidden="true" />
      </router-link>
    </nav>
    <ToolCatalog />
  </PageContainer>
</template>
<script setup lang="ts">
import { ArrowRightOutlined, FormOutlined, LinkOutlined } from '@ant-design/icons-vue'
import { promptPath } from '@/lib/sitePages'
import PageContainer from '@/components/ui/PageContainer.vue'
import ToolCatalog from '@/components/tools/ToolCatalog.vue'
</script>
<style scoped lang="scss">
.tools-heading {
  margin: 8px 0 20px;
  h1 {
    margin: 0 0 6px;
    font-size: clamp(24px, 2vw, 30px);
    font-weight: 650;
    letter-spacing: -0.03em;
    color: var(--color-ink-primary);
  }
  p {
    margin: 0;
    font-size: 14px;
    color: var(--color-ink-secondary);
  }
}
.tools-shortcuts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 28px;
}
.tools-shortcut {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: 18px 20px;
  border: 1px solid var(--color-border-whisper);
  border-radius: 14px;
  background: var(--color-surface-0);
  color: var(--color-ink-primary);
  transition: border-color 0.15s;
  &:hover {
    border-color: var(--color-accent-border);
  }
  &:focus-visible {
    outline: 2px solid var(--color-workbench-blue);
    outline-offset: 3px;
  }
  > div {
    min-width: 0;
  }
  strong {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    font-size: 15px;
    font-weight: 600;
  }
  p {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--color-ink-secondary);
  }
  &__icon {
    flex-shrink: 0;
    padding: 10px;
    border-radius: 10px;
    background: var(--color-surface-1);
    font-size: 20px;
  }
  &__badge {
    padding: 1px 7px;
    border-radius: 5px;
    background: var(--color-workbench-tint);
    color: var(--color-workbench-blue);
    font-size: 11px;
    font-weight: 500;
  }
  &__arrow {
    margin-left: auto;
    flex-shrink: 0;
    color: var(--color-ink-tertiary);
  }
}
@media (max-width: 680px) {
  .tools-shortcuts {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    margin-bottom: 24px;
  }
  .tools-shortcut {
    padding: 14px;
    gap: 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tools-shortcut {
    transition: none;
  }
}
</style>
