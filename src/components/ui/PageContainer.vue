<template>
  <div :class="['page-container', { 'page-container--flush': flush }, className]">
    <slot />
  </div>
</template>

<script setup lang="ts">
interface Props {
  className?: string
  flush?: boolean
}
defineProps<Props>()
</script>

<style scoped lang="scss">
.page-container {
  margin-left: auto;
  margin-right: auto;
  width: 100%;
  max-width: var(--layout-content-width);
  min-width: 0;
  padding: 20px;
  border-radius: var(--radius-panel);
  // background: var(--color-surface-0);

  // @media (min-width: 768px) {
  //   padding: 24px 16px;
  // }

  // @media (min-width: 1024px) {
  //   padding: 32px 16px;
  // }

  &--flush {
    height: 100%;
    min-height: 0;
    width: 100%;
    overflow: hidden;
    max-width: none;
    padding: 0;
    border-radius: 0;
    @media (max-width: 960px) {
      height: auto;
      min-height: 100%;
    }
  }
}
</style>
