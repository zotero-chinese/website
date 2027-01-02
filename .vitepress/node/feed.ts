import type { SiteConfig } from 'vitepress'
import { copyFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { Feed } from 'feed'
import { BLOG_POST_PREFIX } from './git/sources.ts'
import { getPages } from './site-index.ts'
import type { SitePageRecord } from './site-index.ts'

export const siteUrl = 'https://zotero-chinese.com'

/** 订阅源最多收录的条目数，与 Bing / Google News 的抓取量级相当 */
const MAX_ITEMS = 200

/** 站点作者，取不到个人署名时兜底 */
const SITE_AUTHOR = 'Zotero 中文社区'

export interface FeedItem {
  title: string
  link: string
  description: string
  authors: string[]
  date: Date
}

/** 解析博客 frontmatter 的 `date`，统一按东八区零点解释（与 `blog-source.ts` 一致） */
function parseBlogDate(raw: unknown): Date | undefined {
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? undefined : raw
  if (typeof raw === 'number') {
    const date = new Date(raw)
    return Number.isNaN(date.getTime()) ? undefined : date
  }
  if (typeof raw !== 'string' || !raw.trim()) return undefined
  // `2026-1-24` 本身没有时区，V8 会按 UTC 解析；显式声明 UTC+8 以匹配源文件的写作意图
  const date = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(raw) ? raw : `${raw} UTC+8`)
  return Number.isNaN(date.getTime()) ? undefined : date
}

/**
 * 只有博客用 frontmatter 的日期（作者定下的发布日）。
 * wiki 页的 `date` 表示内容对应的 Zotero 版本，与发布时间无关，一律用提交时间。
 */
function pageDate(page: SitePageRecord): Date | undefined {
  const blogDate = page.filePath.startsWith(BLOG_POST_PREFIX) ? parseBlogDate(page.date) : undefined
  if (blogDate) return blogDate
  return page.lastUpdated ? new Date(page.lastUpdated) : undefined
}

/** 挑选进入订阅源的页面并组装条目，标题、描述与作者都已由 `transformPageData` 算好 */
export function buildFeedItems(): FeedItem[] {
  const items: FeedItem[] = []

  for (const page of getPages()) {
    // `feed` 已排除不收录的页面与草稿
    if (!page.feed) continue

    const date = pageDate(page)
    if (!date) continue

    items.push({
      title: page.rawTitle,
      link: `${siteUrl}/${page.url}`,
      description: page.description,
      // git 已把 frontmatter 的署名与提交人合并，这里直接用
      authors: page.authors.length ? page.authors : [SITE_AUTHOR],
      date,
    })
  }

  items.sort((a, b) => b.date.getTime() - a.date.getTime())
  return items.slice(0, MAX_ITEMS)
}

/** 生成站点 RSS 订阅源（`feed.xml`） */
export async function feed(config: SiteConfig) {
  const rss = new Feed({
    title: 'Zotero 中文社区',
    description:
      'Zotero 中文社区提供 Zotero 中文使用手册、插件商店国内镜像、中文 CSL 参考文献样式、转换器与社区博客动态。',
    id: siteUrl,
    link: siteUrl,
    language: 'zh-CN',
    image: `${siteUrl}/logo.png`,
    favicon: `${siteUrl}/logo.png`,
    copyright: 'Copyright © 2018-present Zotero 中文社区及贡献者',
  })

  const items = buildFeedItems()

  for (const item of items) {
    rss.addItem({
      title: item.title,
      id: item.link,
      link: item.link,
      description: item.description,
      // RSS2 允许一条 item 出现多个 `<author>`，阅读器取第一个即可
      author: item.authors.map((name) => ({ name })),
      date: item.date,
    })
  }

  writeFileSync(path.join(config.outDir, 'feed.xml'), rss.rss2())
  // 旧站点兼容性
  copyFileSync(path.join(config.outDir, 'feed.xml'), path.join(config.outDir, 'rss.rss'))
  console.log(`🎉 RSS generated: ${items.length} 条`)
}
