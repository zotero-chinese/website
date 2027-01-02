import type { Ref } from 'vue'
import type { SiteData, SiteDataKey } from '@shared/site-data'
import { SITE_DATA_FILES } from '@shared/site-data'
import { onMounted, ref, useId } from 'vue'
import { serverData } from 'virtual:site-data'

const cache = new Map<SiteDataKey, unknown>()
const pending = new Map<SiteDataKey, Promise<unknown>>()

/** 运行时读取稳定 JSON；请求自动去重，并用条件请求校验是否有更新 */
export async function loadSiteData<K extends SiteDataKey>(key: K): Promise<SiteData[K]> {
  const cached = cache.get(key)
  if (cached !== undefined) return cached as SiteData[K]

  const inflight = pending.get(key)
  if (inflight) return inflight as Promise<SiteData[K]>

  const promise = fetch(`${import.meta.env.BASE_URL}site-data/${SITE_DATA_FILES[key]}`, {
    cache: 'no-cache',
  })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Failed to load site data "${key}": ${response.status}`)
      }
      return (await response.json()) as SiteData[K]
    })
    .then((data) => {
      cache.set(key, data)
      pending.delete(key)
      return data
    })
    .catch((error) => {
      pending.delete(key)
      throw error
    })

  pending.set(key, promise)
  return promise
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '\\u0026',
  '<': '\\u003c',
  '>': '\\u003e',
}

/** 生成可安全放进 HTML 文本的 JSON，避免 `&lt;` 等字符实体膨胀和标签注入 */
export function serializeInlineData(value: unknown): string {
  const json = JSON.stringify(value)
  if (json === undefined) return ''
  return json.replace(/[<>&]/g, (char) => HTML_ESCAPES[char])
}

export interface UseSiteDataOptions<K extends SiteDataKey, T> {
  /** 只把当前页需要的数据内联进 HTML，避免每个页面都携带完整数据集 */
  pick?: (data: SiteData[K]) => T
}

export interface UseSiteDataResult<T> {
  data: Ref<T | undefined>
  /** SSR 时序列化到隐藏元素中的原始 JSON，水合后保持不变 */
  raw: Ref<string>
  elementId: string
}

/**
 * 页面组件的数据入口：
 * - SSR 从 `serverData` 取数并内联到隐藏元素，首屏水合无需额外请求；
 * - 水合时从隐藏元素解析，避免客户端导航/重新挂载时重复请求；
 * - 客户端站内跳转到新页面（没有 SSR 内联数据）时按需 fetch 稳定 JSON。
 */
export function useSiteData<K extends SiteDataKey, T = SiteData[K]>(
  key: K,
  options?: UseSiteDataOptions<K, T>,
): UseSiteDataResult<T> {
  const elementId = useId()
  const pick = options?.pick
  let initial: T | undefined
  let initialRaw = ''

  if (import.meta.env.SSR) {
    const full = serverData?.[key]
    if (full !== undefined) {
      initial = pick ? pick(full) : (full as unknown as T)
      initialRaw = serializeInlineData(initial)
    }
  } else if (typeof document !== 'undefined') {
    const element = document.getElementById(elementId)
    if (element?.textContent) {
      initialRaw = element.textContent
      initial = JSON.parse(initialRaw) as T
    } else if (cache.has(key)) {
      const full = cache.get(key) as SiteData[K]
      initial = pick ? pick(full) : (full as unknown as T)
    }
  }

  const data = ref<T | undefined>(initial) as Ref<T | undefined>
  const raw = ref(initialRaw)

  onMounted(() => {
    if (data.value !== undefined) return
    void loadSiteData(key)
      .then((full) => {
        data.value = pick ? pick(full) : (full as unknown as T)
      })
      .catch((error) => console.error(error))
  })

  return { data, raw, elementId }
}
