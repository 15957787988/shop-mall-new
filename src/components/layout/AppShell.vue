<template>
  <div class="app-shell">
    <div class="app-shell__main">
      <TopBar
        v-if="!isCanvasEditor"
        :is-logged-in="isLoggedIn"
        :user-info="userInfo"
        :on-point-detail-click="openPointDetail"
        :on-buy-points-click="openPointsPurchase"
        :on-vip-click="openVip"
        :on-login-click="openLogin"
        :on-logout-click="handleLogout"
      />

      <main
        ref="content"
        :class="[
          'app-shell__content',
          {
            'app-shell__content--workspace': isToolWorkspace,
            'app-shell__content--canvas': isCanvasEditor,
            'app-shell__content--gallery': isCanvasIndex,
          },
        ]"
      >
        <slot />
        <SiteFooter v-if="showFooter && showPageFooter" />
        <footer
          v-if="showFooter && !isCanvasEditor && !isToolWorkspace && !isCanvasIndex"
          class="app-shell__filing"
        >
          <a
            href="https://beian.miit.gov.cn/#/Integrated/index"
            target="_blank"
            rel="noopener noreferrer"
            >鄂ICP备2026071562号-1</a
          >
        </footer>
      </main>
    </div>

    <PointDetailModal v-if="pointDetailOpen"
      :open="pointDetailOpen"
      :user-id="userInfo?.id"
      @close="pointDetailOpen = false"
    />

    <VipModal v-if="vipOpen"
      :open="vipOpen"
      @close="vipOpen = false"
      @open-points="openPointsPurchase"
      @paid="refreshUserPoint"
    />

    <PointsPurchaseModal v-if="purchaseMounted"
      :open="pointsPurchaseOpen"
      :points="userInfo?.point ?? 0"
      @close="pointsPurchaseOpen = false"
      @paid="refreshUserPoint"
    />

    <LoginModal :open="loginModalOpen" :on-close="closeLogin" :mode="loginModalMode" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, defineAsyncComponent, watch } from 'vue'
import { useRoute } from 'vue-router'
import TopBar from '@/components/layout/TopBar.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import LoginModal from '@/components/features/LoginModal.vue'
import { useAuth } from '@/composables/useAuth'
import { useLiveMemberInfo } from '@/composables/useLiveMemberInfo'

const PointDetailModal = defineAsyncComponent(() => import('@/components/features/PointDetailModal.vue'))
const VipModal = defineAsyncComponent(() => import('@/components/features/VipModal.vue'))
const PointsPurchaseModal = defineAsyncComponent(() => import('@/components/features/PointsPurchaseModal.vue'))

withDefaults(
  defineProps<{
    showFooter?: boolean
  }>(),
  {
    showFooter: true,
  }
)

useLiveMemberInfo()

const route = useRoute()
const content = ref<HTMLElement>()
// 翻译工具和指南共用滚动容器，切换时从新页面顶部开始。
watch(
  () => route.name,
  (name) => {
    if (name === 'VideoTranslation' || name === 'LocalVideoLab' || name === 'VideoTranslationGuide') {
      content.value?.scrollTo(0, 0)
    }
  }
)
const hideFooterOnToolPage = computed(
  () => !!route.meta.creationWorkspace || route.path.startsWith('/tools/')
)
const isToolWorkspace = computed(() => hideFooterOnToolPage.value)
const showPageFooter = computed(() => ['/pricing', '/team', '/templates'].includes(route.path))
const isCanvasEditor = computed(() => route.path === '/canvas')
const isCanvasIndex = computed(() => route.path === '/canvas/index')

const {
  loginModalOpen,
  closeLogin,
  loginModalMode,
  isLoggedIn,
  openLogin,
  logout,
  fetchUserInfo,
  userInfo,
} = useAuth()

const pointDetailOpen = ref(false)
const vipOpen = ref(false)
const purchaseMounted = ref(false)
const pointsPurchaseOpen = ref(false)

function requireLogin(action: () => void) {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }
  action()
}

function openPointDetail() {
  requireLogin(() => {
    pointDetailOpen.value = true
  })
}

function openVip() {
  requireLogin(() => {
    vipOpen.value = true
  })
}

function openPointsPurchase() {
  requireLogin(() => {
    vipOpen.value = false
    purchaseMounted.value = true
    pointsPurchaseOpen.value = true
  })
}

async function refreshUserPoint() {
  await fetchUserInfo()
}

async function handleLogout() {
  await logout()
}
</script>

<style scoped lang="scss">
.app-shell {
  display: flex;
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  overflow: hidden;

  &__main {
    position: relative;
    display: flex;
    min-height: 0;
    min-width: 0;
    flex: 1;
    flex-direction: column;
  }

  &__content {
    flex: 1;
    min-height: 0;
    min-width: 0;
    scrollbar-width: thin;
    background: var(--color-surface-1);
    overflow: auto;

    &--workspace,
    &--canvas {
      overflow: hidden;
    }

    &--gallery {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background-color: var(--color-surface-1);
      background-image: radial-gradient(var(--color-border-whisper) 1px, transparent 1px);
      background-size: 22px 22px;
    }
  }
  &__filing {
    flex-shrink: 0;
    padding: 8px 16px;
    background: var(--color-surface-1);
    text-align: center;
    font-size: 12px;
    line-height: 1.5;
    a {
      color: var(--color-ink-secondary);
      text-decoration: none;
      &:hover {
        text-decoration: underline;
      }
      &:focus-visible {
        outline: 2px solid var(--color-workbench-blue);
        outline-offset: 3px;
      }
    }
  }
}
@media (max-width: 960px), (max-height: 600px) {
  .app-shell__content--workspace {
    overflow-y: auto;
  }
}
</style>
