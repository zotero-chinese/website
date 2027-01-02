<script setup lang="ts">
import type { BannerItem } from '@shared/banner'
import { useSiteData } from '@theme/composables/useSiteData'
import { useData } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const LOCAL_STORAGE_KEY = 'banner-dismissed-items'
const TURN_INTERVAL_MS = 10_000
const BANNER_HEIGHT = '50px'

const { lang } = useData()
const { data: items, raw: itemsRaw, elementId: itemsElementId } = useSiteData('banner')
const dismissedIds = ref<Set<string>>(new Set())
const visibleItems = computed<BannerItem[]>(() =>
  (items.value ?? []).filter((item) => !dismissedIds.value.has(item.id)),
)
const showBanner = ref(true)
const currentIndex = ref(0)
const timer = ref<ReturnType<typeof setInterval> | null>(null)

const currentItem = computed(() => {
  if (visibleItems.value.length === 0) return null
  return visibleItems.value[currentIndex.value % visibleItems.value.length]
})
const currentText = computed(() => {
  const item = currentItem.value
  return lang.value.startsWith('en') && item?.textEn ? item.textEn : item?.text
})
const hasMultipleItems = computed(() => visibleItems.value.length > 1)

function getDismissedItems(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const dismissed = localStorage.getItem(LOCAL_STORAGE_KEY)
    return dismissed ? new Set(JSON.parse(dismissed) as string[]) : new Set()
  } catch {
    return new Set()
  }
}

function turn(step: number) {
  const length = visibleItems.value.length
  if (length > 0) currentIndex.value = (currentIndex.value + step + length) % length
}

function stopAutoScroll() {
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }
}

function startAutoScroll() {
  if (hasMultipleItems.value && !timer.value) {
    timer.value = setInterval(() => turn(1), TURN_INTERVAL_MS)
  }
}

// 用户翻页后重新计时
function resetAutoScroll() {
  stopAutoScroll()
  startAutoScroll()
}

function dismissBanner() {
  if (currentItem.value) {
    dismissedIds.value.add(currentItem.value.id)
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([...dismissedIds.value]))
  }
  showBanner.value = false
  stopAutoScroll()
}

function applyLayoutTopHeight(height: string) {
  document.documentElement.style.setProperty('--vp-layout-top-height', height)
}

onMounted(() => {
  dismissedIds.value = getDismissedItems()
  showBanner.value = visibleItems.value.length > 0
  startAutoScroll()
  applyLayoutTopHeight(showBanner.value ? BANNER_HEIGHT : '0px')
})

watch(showBanner, (visible) => {
  applyLayoutTopHeight(visible ? BANNER_HEIGHT : '0px')
})

// 客户端站内跳转时数据是异步 fetch 的，拿到后再显示并启动轮播
watch(visibleItems, (items) => {
  if (typeof window === 'undefined') return
  showBanner.value = items.length > 0
  if (items.length > 0) startAutoScroll()
  else stopAutoScroll()
})

onBeforeUnmount(() => {
  stopAutoScroll()
  applyLayoutTopHeight('0px')
})
</script>

<template>
  <div :id="itemsElementId" hidden aria-hidden="true" v-html="itemsRaw"></div>
  <div v-if="showBanner && currentItem" class="banner" :class="`banner-${currentItem.type}`">
    <div class="banner-content">
      <span v-if="currentItem.type === 'blog'">📢 社区博客有更新：</span>
      <a v-if="currentItem.url" :href="currentItem.url" class="banner-link">{{ currentText }}</a>
      <span v-else>{{ currentText }}</span>
    </div>

    <!-- 翻页控制（多个项目时显示） -->
    <div v-if="hasMultipleItems" class="banner-pagination">
      <button
        class="btn"
        title="上一条"
        @click="
          () => {
            turn(-1)
            resetAutoScroll()
          }
        "
      >
        ‹
      </button>
      <span class="pagination-indicator">{{ currentIndex + 1 }}/{{ visibleItems.length }}</span>
      <button
        class="btn"
        title="下一条"
        @click="
          () => {
            turn(1)
            resetAutoScroll()
          }
        "
      >
        ›
      </button>
    </div>

    <button class="btn close-btn" @click="dismissBanner">✕</button>
  </div>
</template>

<style scoped>
.banner {
  position: fixed;
  inset: 0 0 auto;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 8px;
  /* 高度取脚本写入的变量，保证与页面让位的 --vp-layout-top-height 一致 */
  height: var(--vp-layout-top-height, 50px);
  padding: 0 15px;
  color: white;
  font-weight: bold;
  text-align: center;
}

.banner-blog {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.banner-announcement {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.banner-content {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.banner-link {
  font-weight: bold;
  text-decoration: underline;
}

.banner-blog .banner-link:hover {
  opacity: 0.8;
}

.banner-announcement .banner-link {
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 44px;
  color: #20132c;
}

.banner-announcement .banner-link:hover {
  text-decoration-thickness: 2px;
}

.banner-pagination {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.pagination-indicator {
  min-width: 40px;
  font-size: 12px;
  opacity: 0.9;
}

.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  height: 32px;
  padding: 4px 8px;
  border: 1px solid rgba(255, 255, 255, 0.5);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  font-size: 18px;
  cursor: pointer;
  transition:
    background-color 0.2s,
    border-color 0.2s;
}

.btn:hover {
  border-color: rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.3);
}

.btn:active {
  background: rgba(255, 255, 255, 0.4);
}

.close-btn:hover {
  border-color: #ff3b30;
  background: rgba(255, 59, 48, 0.8);
}

@media (max-width: 768px) {
  .banner {
    padding: 0 8px;
    font-size: 12px;
  }

  .banner-announcement {
    font-size: 14px;
  }

  .banner-content {
    gap: 6px;
  }

  .banner-pagination {
    display: none;
  }
}
</style>
