import { getPage, normalizeKey } from './site-index.ts'

/** VitePress 未导出 `SitemapItem`，这里只声明用到的字段 */
interface SitemapItem {
  url: string
  lastmod?: string | number | Date
  links?: unknown[]
}

/** 条目通常带 `url`，也允许直接给路径字符串 */
type SitemapEntry = string | SitemapItem

/** 导航中不可达的页面：自述、行为准则、贡献者名单 */
const EXCLUDED = /^\/?(AGENTS|README|code_of_conduct|contributors?|public\/readme?)(\.html)?$/i

function entryUrl(item: SitemapEntry): string {
  return typeof item === 'string' ? item : item.url
}

/** 从 sitemap 条目取出查表用的键 */
export function itemKey(item: SitemapEntry): string {
  // 条目偶尔是完整 URL（`hostname` 由 `SitemapStream` 拼接，此处通常还是相对路径）
  return normalizeKey(entryUrl(item).replace(/^https?:\/\/[^/]+/, ''))
}

/**
 * 过滤不可达页面并按 url 去重。
 *
 * `resolve` 返回 `undefined` 时退回路径正则，避免索引之外的页面被误留。
 */
export function filterItems<T extends SitemapEntry>(
  items: T[],
  resolve: (key: string) => boolean | undefined = () => undefined,
): T[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    const url = entryUrl(item)
    if (seen.has(url)) return false
    const key = itemKey(item)
    const indexable = resolve(key)
    if (indexable === undefined ? EXCLUDED.test(key) : !indexable) return false
    seen.add(url)
    return true
  })
}

/**
 * VitePress `sitemap.transformItems`：过滤不可达页面并按 url 去重。
 *
 * `<lastmod>` 不用在这里补：`transformPageData` 写下的 `pageData.lastUpdated` 会由
 * VitePress 记进 `pageMetaMap`，`generateSitemap` 在调用本钩子之前就用它填好了。
 *
 * 交给 VitePress 自己的 `SitemapStream` 序列化，URL 编码与 hreflang 都由它处理。
 */
export async function transformItems<T extends SitemapEntry>(items: T[]): Promise<T[]> {
  return filterItems(items, (key) => getPage(key)?.indexable)
}
