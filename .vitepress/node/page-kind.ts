import { BLOG_POST_PREFIX, WIKI_PAGE_PREFIX } from './git/sources.ts'

/** 导航中不可达的页面：自述、行为准则、贡献者名单 */
const EXCLUDED = /(^|\/)(AGENTS|README|readme|code_of_conduct|contributors?)\.md$/i

/**
 * 判断是否为应被搜索引擎收录的页面（传入 rewrites 之前的 `filePath`）。
 *
 * 仓库自述、行为准则、贡献者名单在导航中不可达，收录只在搜索结果里制造噪音。
 */
export function isIndexable(filePath: string): boolean {
  if (!filePath) return false // 虚拟页面（如 404）
  if (filePath === '404.md') return false
  if (EXCLUDED.test(filePath)) return false
  if (/\.vitepress\//.test(filePath)) return false
  return true
}

/**
 * 判断某页是否具备订阅源内容页的形态（只看目录）。
 *
 * 同目录下的自述、行为准则也满足，是否真正收录由 {@link isIndexable} 与草稿标记把关。
 */
export function isFeedPage(filePath: string): boolean {
  return filePath.startsWith(WIKI_PAGE_PREFIX) || filePath.startsWith(BLOG_POST_PREFIX)
}
