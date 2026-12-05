import { inBrowser, useRouter } from 'vitepress'
import { onMounted, onUnmounted } from 'vue'

/** 到达页面后最多纠正这么久，超时即放手，避免长时间干扰阅读 */
export const ANCHOR_SETTLE_MS = 2000

const SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
  'Spacebar',
])

const USER_INPUT_EVENTS = ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown'] as const

/** 把 URL hash 还原成元素 id，兼容未编码与已编码的中文标题 */
export function decodeHashId(hash: string): string {
  if (!hash) return ''
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (!raw) return ''
  try {
    return decodeURIComponent(raw)
  } catch {
    // hash 内含非法转义序列，按原样使用
    return raw
  }
}

export function findHashTarget(hash: string): HTMLElement | null {
  const id = decodeHashId(hash)
  return id ? document.getElementById(id) : null
}

/**
 * 把当前 hash 的目标标题滚回视口顶部，直到页面高度不再变化或读者开始操作。
 *
 * VitePress 只在路由切换的瞬间滚动一次，图片懒加载撑开页面后读者会被顶离标题；
 * 这里在文档尺寸变化时补一次滚动，并在读者自己滚动 / 触摸 / 按键时立刻退出。
 *
 * @returns 停止函数；没有可定位的 hash 时返回 `undefined`
 */
export function stabilizeAnchorScroll(hash: string): (() => void) | undefined {
  if (!inBrowser || !decodeHashId(hash)) return undefined

  let stopped = false
  let rafId = 0
  let retryTimer: ReturnType<typeof setTimeout> | undefined

  const settleTimer = setTimeout(() => stop(), ANCHOR_SETTLE_MS)
  const resizeObserver = new ResizeObserver(schedule)

  function scrollToTarget() {
    // 每次重新查询，兼顾首屏内容迟迟未挂载与跨页后旧节点卸载
    const target = findHashTarget(hash)
    if (!target) {
      retry()
      return
    }
    target.scrollIntoView({ block: 'start' })
  }

  function schedule() {
    if (stopped || rafId) return
    rafId = requestAnimationFrame(() => {
      rafId = 0
      if (stopped) return
      scrollToTarget()
    })
  }

  /** 目标标题可能比本组件晚挂载，短时间内重试几次 */
  function retry() {
    if (stopped || retryTimer) return
    retryTimer = setTimeout(() => {
      retryTimer = undefined
      schedule()
    }, 50)
  }

  function onLoad(event: Event) {
    if (event.target instanceof HTMLImageElement) schedule()
  }

  function onUserInput(event: Event) {
    if (event.type === 'keydown' && !SCROLL_KEYS.has((event as KeyboardEvent).key)) return
    stop()
  }

  function stop() {
    if (stopped) return
    stopped = true
    if (rafId) cancelAnimationFrame(rafId)
    clearTimeout(settleTimer)
    if (retryTimer) clearTimeout(retryTimer)
    resizeObserver.disconnect()
    document.removeEventListener('load', onLoad, true)
    for (const type of USER_INPUT_EVENTS) window.removeEventListener(type, onUserInput, true)
  }

  document.addEventListener('load', onLoad, true)
  for (const type of USER_INPUT_EVENTS) {
    window.addEventListener(type, onUserInput, { capture: true, passive: true })
  }
  resizeObserver.observe(document.body)

  schedule()

  return stop
}

/**
 * 从带锚点的链接进入、或站内跳转到锚点时，稳定目标标题的位置。
 * 需在组件 `setup` 期间调用，以便包裹注入的 `router` 钩子。
 */
export function useAnchorScrollStabilizer() {
  if (!inBrowser) return

  const router = useRouter()
  let stop: (() => void) | undefined

  function restart(hash: string) {
    stop?.()
    stop = stabilizeAnchorScroll(hash)
  }

  const afterRouteChange = router.onAfterRouteChange
  router.onAfterRouteChange = (to) => {
    afterRouteChange?.(to)
    restart(new URL(to, location.origin).hash)
  }

  onMounted(() => restart(location.hash))
  onUnmounted(() => stop?.())
}
