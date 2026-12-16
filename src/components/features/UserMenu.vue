<template>
  <div ref="rootRef" class="user-menu">
    <button
      type="button"
      class="user-menu__trigger"
      :title="isLoggedIn ? userName ?? '账户' : '登录'"
      :aria-label="isLoggedIn ? '账户菜单' : '登录'"
      :aria-expanded="open"
      @click="handleAvatarClick"
    >
      <img
        v-if="userAvatar"
        :src="userAvatar"
        :alt="userName ?? ''"
        class="user-menu__avatar"
      />
      <div v-else class="user-menu__avatar-fallback">
        <span class="user-menu__avatar-letter">
          {{ isLoggedIn ? userName?.charAt(0) ?? 'U' : '?' }}
        </span>
      </div>
    </button>

    <div v-if="open && isLoggedIn" class="user-menu__dropdown">
      <div v-if="userName || userUid" class="user-menu__profile">
        <span class="user-menu__mark" aria-hidden="true">{{ userName?.charAt(0) || 'U' }}</span>
        <div class="user-menu__identity">
          <p v-if="userName" class="user-menu__name">{{ userName }}</p>
          <p v-if="userUid" class="user-menu__id"><span>ID</span>{{ userUid }}</p>
        </div>
      </div>
      <PointBalance :key="userUid" :recharge="handleRecharge" />
      <button type="button" class="user-menu__history" @click="open = false; historyOpen = true">
        <HistoryOutlined /> 充值记录
        <RightOutlined style="margin-left: auto; font-size: 11px" />
      </button>
      <button type="button" class="user-menu__logout" @click="handleLogout">
        <LogoutOutlined class="user-menu__logout-icon" />
        退出登录
      </button>
    </div>
    <RechargeHistory v-if="historyOpen && isLoggedIn" @close="historyOpen = false" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import PointBalance from './PointBalance.vue'
import RechargeHistory from './RechargeHistory.vue'
import { LogoutOutlined, HistoryOutlined, RightOutlined } from '@ant-design/icons-vue'

const props = defineProps<{
  isLoggedIn: boolean
  userName?: string
  userAvatar?: string
  userUid?: string
}>()

const emit = defineEmits<{
  login: []
  logout: []
  recharge: []
}>()

const historyOpen = ref(false)
watch(() => [props.isLoggedIn, props.userUid], () => { historyOpen.value = false })
const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)

function handleDocClick(e: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    open.value = false
  }
}

watch(open, (isOpen) => {
  if (isOpen) {
    document.addEventListener('mousedown', handleDocClick)
  } else {
    document.removeEventListener('mousedown', handleDocClick)
  }
})

onUnmounted(() => {
  document.removeEventListener('mousedown', handleDocClick)
})

function handleAvatarClick() {
  if (!props.isLoggedIn) {
    emit('login')
    return
  }
  open.value = !open.value
}

function handleRecharge() {
  open.value = false
  emit('recharge')
}

function handleLogout() {
  open.value = false
  emit('logout')
}
</script>

<style scoped lang="scss">
.user-menu {
  position: relative;
  flex-shrink: 0;

  &__trigger {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 4px;
    border: none;
    background: transparent;
    cursor: pointer;
    padding: 0;
  }

  &__avatar {
    width: 32px;
    height: 32px;
    border-radius: 9999px;
    object-fit: cover;
    box-shadow: 0 0 0 2px var(--color-surface-0);
  }

  &__avatar-fallback {
    display: flex;
    width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    background: var(--color-surface-2);
    box-shadow: 0 0 0 2px var(--color-surface-0);
  }

  &__avatar-letter {
    font-size: 12px;
    font-weight: 500;
    color: var(--color-ink-tertiary);
  }

  &__dropdown {
    position: absolute;
    right: 0;
    top: calc(100% + 8px);
    z-index: var(--z-dropdown);
    width: min(286px, calc(100vw - 32px));
    overflow: hidden;
    border-radius: 14px;
    border: 1px solid var(--color-border-whisper);
    background: var(--color-surface-0);
    padding: 6px;
    box-shadow: var(--shadow-lift);
    animation: user-menu-in 0.16s var(--motion-ease);
  }

  &__profile {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 8px 10px;
    border-bottom: 1px solid var(--color-border-whisper);
  }

  &__mark {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 999px;
    background: var(--color-workbench-tint);
    color: var(--color-workbench-blue);
    font-size: 14px;
    font-weight: 600;
  }

  &__identity {
    min-width: 0;
  }

  &__name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--color-ink-primary);
  }

  &__id {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin: 3px 0 0;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.04em;
    line-height: 1.3;
    color: var(--color-ink-tertiary);

    span {
      margin-right: 4px;
      color: var(--color-ink-quaternary);
    }
  }

  &__history,
  &__logout {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
    padding: 8px 10px;
    border: none;
    border-radius: 8px;
    background: transparent;
    text-align: left;
    font-size: 13px;
    color: var(--color-ink-secondary);
    cursor: pointer;

    &:hover {
      background: var(--color-surface-1);
      color: var(--color-danger);
    }

    &:focus-visible {
      outline: 2px solid var(--color-workbench-blue);
      outline-offset: 1px;
    }
  }

  &__history:hover { color: var(--color-workbench-blue); }

  &__logout-icon {
    font-size: 14px;
  }
}

@keyframes user-menu-in {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .user-menu__dropdown {
    animation: none;
  }
}
</style>
