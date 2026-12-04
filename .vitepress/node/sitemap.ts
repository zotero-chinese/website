import { getPage, normalizeKey } from './site-index.ts'

/** VitePress 未导出 `SitemapItem`，这里只声明用到的字段 */
interface SitemapItem {
  url: string
  lastmod?: string | number | Date
}

/** 条目通常带 `url`，也允许直接给路径字符串 */
type SitemapEntry = string | SitemapItem

/** 导航中不可达的页面：自述、行为准则、贡献者名单 */
const EXCLUDED = /^\/?(AGENTS|README|code_of_conduct|contributors?|public\/readme?)(\.html)?$/i

/** 语言目录前缀，`/en/plugins/` 与 `/plugins/` 指向同一份内容 */
const LOCALE_PREFIXES = ['en']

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

/** 语言页面没有独立数据源，去掉语言前缀后再查一次 */
function lookupLastmod(key: string): number | undefined {
  const direct = getPage(key)?.lastmod
  if (direct) return direct

  for (const prefix of LOCALE_PREFIXES) {
    if (key.startsWith(`${prefix}/`)) return getPage(key.slice(prefix.length + 1))?.lastmod
  }
  return undefined
}

/**
 * VitePress `sitemap.transformItems`：过滤条目并补上 `<lastmod>`。
 *
 * 交给 VitePress 自己的 `SitemapStream` 序列化，URL 编码与 hreflang 都由它处理。
 */
export async function transformItems<T extends SitemapEntry>(items: T[]): Promise<T[]> {
  const kept = filterItems(items, (key) => getPage(key)?.indexable)

  return kept.map((item) => {
    // 字符串条目没有位置挂 lastmod，VitePress 也不会这样传，保持原样
    if (typeof item === 'string') return item
    const lastmod = lookupLastmod(itemKey(item))
    if (!lastmod) return item
    return Object.assign({}, item, { lastmod: new Date(lastmod).toISOString() })
  })
}
