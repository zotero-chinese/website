/**
 * VitePress 未导出 sitemap 条目类型，这里按用到的字段局部声明。
 *
 * 条目既可能是字符串，也可能是带 `url` 的对象。
 */
export type SitemapItemLike = string | { url: string }

/**
 * 站点导航中不可达、对搜索用户无价值的页面不进 sitemap：
 * 仓库自述（AGENTS/README）、行为准则、贡献者名单等。
 * 注意 item.url 是不带前导斜杠的相对路径（如 `about`），需先归一化再匹配。
 */
const EXCLUDED = /^\/?(AGENTS|README|code_of_conduct|contributors?|public\/readme?)(\.html)?$/i

/**
 * sitemap 条目过滤。
 *
 * 同一 URL 可能因 rewrites 或多语言分组被写入多次，
 * 重复的 `<url>` 会稀释 sitemap 质量，这里按 loc 去重。
 */
export function transformItems(items: SitemapItemLike[]): SitemapItemLike[] {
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
