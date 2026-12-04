import type { PageData, SiteConfig } from 'vitepress'
import { cacheAllGitTimestamps, getGitTimestamp } from 'vitepress'
import { attachGitInfo } from './git.ts'
import { applySitemapLastmod } from './git-timestamps.ts'

export { attachGitInfo } from './git.ts'

/**
 * 全站 Git 信息在站点配置中的片段。
 *
 * 两件事互补：
 * 1. 页面级 —— 把页面的贡献者与更新日志写入 `page.git`，供页脚组件渲染；
 * 2. 构建末 —— 回填 sitemap 的 `<lastmod>`，让搜索引擎判断页面新旧。
 */

/** 把 Git 信息挂到页面数据上（`transformPageData` 片段） */
export function transformPageData(page: PageData): void {
  attachGitInfo(page)
}

/** 构建末尾回填 sitemap lastmod，返回写入条数 */
export async function sitemapLastmod(config: SiteConfig): Promise<number> {
  return applySitemapLastmod(config, cacheAllGitTimestamps, getGitTimestamp)
}
