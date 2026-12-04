import type { PageData } from 'vitepress'
import type { Translator } from './market-translators/data/translators.data.ts'
import type { PluginFullInfo } from './market-plugins/data/plugin-data.ts'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { sitePageTimestamp } from './git/git.ts'
import { isFeedPage, isIndexable } from './page-kind.ts'
import { getTransformedPlugins } from './market-plugins/data/plugin-data.ts'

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

const TRANSLATORS_DASHBOARD = path.resolve(
  '.vitepress/node/market-translators/data/raw/dashboard.json',
)

/** 插件列表页的源文件，更新时间取全部插件里最新的一次发布 */
const PLUGIN_LIST_PAGES = new Set(['plugins/index.md', 'en/plugins/index.md'])
/** 转换器列表页的源文件，更新时间取全部转换器里最近的一次更新 */
const TRANSLATOR_LIST_PAGES = new Set(['translators/index.md', 'en/translators/index.md'])

function toMs(raw: string | undefined): number | undefined {
  if (!raw) return undefined
  const ms = new Date(raw).getTime()
  return Number.isNaN(ms) ? undefined : ms
}

/** 列表页的更新时间备忘：数据是构建期常量，算一次即可 */
const latestByList = new Map<string, number | undefined>()

/** 全部插件里最新的一次发布 */
function latestPluginRelease(): number | undefined {
  let latest = 0
  for (const plugin of getTransformedPlugins()) {
    const ms = toMs(plugin.releases[0]?.releaseDate)
    if (ms && ms > latest) latest = ms
  }
  return latest || undefined
}

/** 全部转换器里最近的一次更新，列表页没有对应的源文件，只能直接读数据 */
function latestTranslatorUpdate(): number | undefined {
  if (!existsSync(TRANSLATORS_DASHBOARD)) return undefined
  try {
    const dashboard = JSON.parse(readFileSync(TRANSLATORS_DASHBOARD, 'utf8')) as Record<
      string,
      Translator
    >
    let latest = 0
    for (const translator of Object.values(dashboard)) {
      const ms = toMs(translator.header?.lastUpdated)
      if (ms && ms > latest) latest = ms
    }
    return latest || undefined
  } catch {
    return undefined
  }
}

function latestForList(page: 'plugin' | 'translator'): number | undefined {
  if (!latestByList.has(page)) {
    latestByList.set(page, page === 'plugin' ? latestPluginRelease() : latestTranslatorUpdate())
  }
  return latestByList.get(page)
}

/**
 * 数据驱动的页面（插件、转换器的详情页与列表页）的更新时间。
 *
 * 一个动态路由模板文件承载数百个页面，查模板文件的提交时间会让这些页面共用同一个值；
 * 它们的内容实际随上游数据变化，因此时间优先取自数据本身。
 * 转换器详情页的 `page.git` 更新日志时间更精确（记录的是最近一次实际改动），
 * 仅在没有更新日志时才退回 `header.lastUpdated`。
 */
function dataDrivenLastmod(pageData: PageData): number | undefined {
  const plugin = pageData.params?.plugin as PluginFullInfo | undefined
  if (plugin) return toMs(plugin.releases[0]?.releaseDate)

  const translator = pageData.params?.translator as Translator | undefined
  if (translator?.header && !pageData.git?.changelog?.length) {
    return toMs(translator.header.lastUpdated)
  }

  const filePath = pageData.filePath
  if (!filePath) return undefined
  if (PLUGIN_LIST_PAGES.has(filePath)) return latestForList('plugin')
  if (TRANSLATOR_LIST_PAGES.has(filePath)) return latestForList('translator')
  return undefined
}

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
