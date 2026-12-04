import type { PageData } from 'vitepress'
import { sitePageTimestamp } from './git/git.ts'
import { isFeedPage, isIndexable } from './page-kind.ts'
import { dataDrivenLastmod } from './page-lastmod.ts'

/** 构建期在 `transformPageData` 里为每一页记下的摘要，供 sitemap 与订阅源复用 */
export interface SitePageRecord {
  /** `generateSitemap` 使用的 URL 形式，首页为空串 */
  url: string
  /** 源文件相对 srcDir 的路径（rewrites 之前） */
  filePath: string
  /** SEO 改写前的标题，订阅源使用 */
  rawTitle: string
  description: string
  indexable: boolean
  /** 最近一次提交的时间戳，毫秒 */
  lastmod?: number
  date?: string | number | Date
  draft: boolean
  /** 作者列表，已由 git 片段合并 frontmatter 署名与提交人 */
  authors: string[]
  /** 是否收录进订阅源：内容页形态、可收录、且不是草稿 */
  feed: boolean
}

const records = new Map<string, SitePageRecord>()

/**
 * 把页面路径归一化成查表用的键。
 *
 * `pageData` 里没有 URL 字段，`transformItems` 收到的条目也不带前导斜杠，
 * 两边形状不同，统一成「无前导斜杠、目录保留尾斜杠」才能互查。
 */
export function normalizeKey(path: string): string {
  return path
    .replace(/^\/+/, '')
    .replace(/\.html$/, '')
    .replace(/(^|\/)index\.md$/, '$1')
    .replace(/\.md$/, '')
}

/** 记录一页的最终结果，供 sitemap / feed 复用 */
export function recordPage(pageData: PageData): void {
  const url = normalizeKey(pageData.relativePath)
  const indexable = isIndexable(pageData.filePath)

  // 覆盖写入：dev 下同一页会因 HMR 重复经过这里
  records.set(url, {
    url,
    filePath: pageData.filePath,
    rawTitle: pageData.rawTitle,
    description: pageData.description,
    indexable,
    // 数据驱动的页面（插件详情页等）时间取自数据本身，其次是更新日志首条（最近一次提交），
    // 最后才查主仓库的提交时间
    lastmod:
      dataDrivenLastmod(pageData) ??
      pageData.git?.changelog?.[0]?.time ??
      sitePageTimestamp(pageData),
    date: pageData.frontmatter.date as string | number | Date | undefined,
    draft: Boolean(pageData.frontmatter.draft),
    authors: pageData.git?.contributors?.map(({ name }) => name) ?? [],
    feed: indexable && !pageData.frontmatter.draft && isFeedPage(pageData.filePath),
  })
}

/** 全部页面记录，按记录顺序 */
export function getPages(): SitePageRecord[] {
  return [...records.values()]
}

/** 按 {@link normalizeKey} 的结果查页面记录 */
export function getPage(url: string): SitePageRecord | undefined {
  return records.get(url)
}

/** 测试用：清空已记录的结果 */
export function resetPages(): void {
  records.clear()
}
