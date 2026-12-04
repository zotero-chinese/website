/** VitePress 未导出 sitemap 条目类型，用泛型约束保持调用方类型不变 */
type SitemapItemLike = string | { url: string }

/** 导航中不可达的页面：自述、行为准则、贡献者名单 */
const EXCLUDED = /^\/?(AGENTS|README|code_of_conduct|contributors?|public\/readme?)(\.html)?$/i

/** 过滤不可达页面，并按 loc 去重（rewrites 与多语言分组会产生重复条目） */
export function transformItems<T extends SitemapItemLike>(items: T[]): T[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    const loc = typeof item === 'string' ? item : item.url
    const pathname = loc.replace(/^https?:\/\/[^/]+/, '').replace(/\.html$/, '')
    if (EXCLUDED.test(pathname)) return false
    if (seen.has(loc)) return false
    seen.add(loc)
    return true
  })
}
