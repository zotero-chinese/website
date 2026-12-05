<script setup lang="ts">
import type { BannerItem } from '@shared/banner'
import { data as items } from '@data/banner.data'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

/**
 * 顶部横幅：近期博文 + 人工公告。
 *
 * 数据由 `banner.data.ts` 在构建期合并并过滤，过期与未生效的条目不会进入
 * 客户端产物，因此这里拿到即展示，不做任何时间判断。
 */

const LOCAL_STORAGE_KEY = 'banner-dismissed-items'
const TURN_INTERVAL_MS = 10_000
const BANNER_HEIGHT = '50px'

const dismissedIds = ref<Set<string>>(new Set())
const visibleItems = computed<BannerItem[]>(() =>
  items.filter((item) => !dismissedIds.value.has(item.id)),
)
const showBanner = ref(true)
const currentIndex = ref(0)
const timer = ref<ReturnType<typeof setInterval> | null>(null)

const currentItem = computed(() => {
  if (visibleItems.value.length === 0) return null
  return visibleItems.value[currentIndex.value % visibleItems.value.length]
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

onBeforeUnmount(() => {
  stopAutoScroll()
  applyLayoutTopHeight('0px')
})
</script>

<template>
  <div v-if="showBanner && currentItem" class="banner" :class="[`banner-${currentItem.type}`]">
    <div class="banner-content">
      <template v-if="currentItem.url">
        <span>📢 社区博客有更新：</span>
        <a :href="currentItem.url" class="banner-link">{{ currentItem.text }}</a>
      </template>
      <template v-else>
        <span>{{ currentItem.text }}</span>
      </template>
    </div>

    <!-- 翻页控制（多个项目时显示） -->
    <div v-if="hasMultipleItems" class="banner-pagination">
      <button
        class="btn pagination-btn prev-btn"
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
        class="btn pagination-btn next-btn"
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
  top: 0;
  left: 0;
  width: 100%;
  height: 50px;
  color: white;
  text-align: center;
  padding: 12px 15px;
  font-weight: bold;
  z-index: 1000;
  position: fixed;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.3s ease-in-out;
}

.banner.banner-blog {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.banner.banner-announcement {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.banner-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  flex: 1;
  min-height: 20px;
}

.banner-link {
  color: white;
  text-decoration: underline;
  font-weight: bold;
}

.banner-link:hover {
  opacity: 0.8;
}

.banner-pagination {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: 12px;
  margin-right: 20px;
  white-space: nowrap;
}

.btn {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.5);
  color: white;
  font-size: 18px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  height: 32px;
}

.pagination-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  border-color: rgba(255, 255, 255, 0.8);
}

.pagination-btn:active {
  background: rgba(255, 255, 255, 0.4);
}

.pagination-indicator {
  font-size: 12px;
  opacity: 0.9;
  min-width: 40px;
}

.close-btn:hover {
  background: rgba(255, 59, 48, 0.8);
  border-color: rgba(255, 59, 48, 1);
}

@media (max-width: 768px) {
  .banner {
    font-size: 12px;
    padding: 10px 8px;
    flex-wrap: nowrap;
    justify-content: space-between;
  }

  .banner-content {
    gap: 6px;
    flex: 1;
  }

  .banner-pagination {
    display: none;
  }

  .close-btn {
    margin-left: auto;
  }

  .banner.banner-announcement {
    font-size: 14px;
  }

  .pagination-btn {
    min-width: 28px;
    height: 28px;
    font-size: 16px;
  }

  .pagination-indicator {
    font-size: 11px;
    min-width: 36px;
  }
}
</style>
