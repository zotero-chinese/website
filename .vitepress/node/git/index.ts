import type { PageData, SiteConfig } from 'vitepress'
import { cacheAllGitTimestamps, getGitTimestamp } from 'vitepress'
import { attachGitInfo } from './git.ts'
import { applySitemapLastmod } from './git-timestamps.ts'

/** `transformPageData` 片段：把贡献者与更新日志写入 `page.git`，供页脚渲染 */
export function transformPageData(pageData: PageData): void {
  attachGitInfo(pageData)
}

/** `buildEnd` 片段：回填 sitemap lastmod，返回写入条数 */
export async function buildEnd(config: SiteConfig): Promise<number> {
  return applySitemapLastmod(config, cacheAllGitTimestamps, getGitTimestamp)
}
