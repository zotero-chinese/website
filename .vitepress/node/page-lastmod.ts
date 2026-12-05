import type { PageData } from 'vitepress'
import { sitePageTimestamp } from './git/git.ts'
import type { PluginFullInfo } from './market-plugins/data/plugin-data.ts'
import { getTransformedPlugins } from './market-plugins/data/plugin-data.ts'
import type { Translator } from './market-translators/data/translators.data.ts'

/**
 * 写入页面的更新时间，`pageData.lastUpdated` 的唯一来源。
 *
 * 时间优先取自 `pageData` 本身；插件详情页与插件列表页例外：前者由模板文件渲染，
 * 拿不到自己的提交，改用数据里的 `plugin.lastUpdated`；后者取全部插件最新的一次发布。
 * 写入后由 VitePress 带进页面载荷、sitemap 的 `<lastmod>` 与订阅源，下游只读该字段。
 */
export function applyPageLastUpdated(pageData: PageData): void {
  // 与 VitePress 的约定一致：`lastUpdated: false` 关闭该页的时间，显式给定日期则直接用
  const override = pageData.frontmatter.lastUpdated
  if (override === false) return
  if (override instanceof Date) {
    pageData.lastUpdated = override.getTime()
    return
  }

  // 插件详情页与列表页都由模板或列表文件渲染，拿不到与自己对应的提交，时间取自数据；
  // 数据未抓取（例如只跑测试）时仍退回源文件的提交时间，免得留空
  const plugin = pageData.params?.plugin as PluginFullInfo | undefined
  if (plugin) {
    pageData.lastUpdated = toMs(plugin.lastUpdated) ?? sitePageTimestamp(pageData)
    return
  }
  if (PLUGIN_LIST_PAGES.has(pageData.filePath)) {
    pageData.lastUpdated = latestPluginRelease() ?? sitePageTimestamp(pageData)
    return
  }

  // Git 更新日志来自真实提交（样式的批量格式化提交由 `page-git` 另行处理），
  // 比数据里手写的日期更可靠，因此优先；
  // 转换器的 Git 数据由 `trends` 合成，没有时退回数据里的更新时间
  const translator = pageData.params?.translator as Translator | undefined
  pageData.lastUpdated =
    pageData.git?.changelog?.[0]?.time ??
    toMs(translator?.header?.lastUpdated) ??
    sitePageTimestamp(pageData)
}

/** 插件列表页的源文件，更新时间取全部插件里最新的一次发布 */
const PLUGIN_LIST_PAGES = new Set(['plugins/index.md', 'en/plugins/index.md'])

/** 数据是构建期常量，算一次即可 */
let latestPluginReleaseMs: number | undefined

/** 全部插件里最新的一次发布 */
function latestPluginRelease(): number | undefined {
  if (latestPluginReleaseMs === undefined) {
    let latest = 0
    for (const plugin of getTransformedPlugins()) {
      const ms = toMs(plugin.lastUpdated)
      if (ms && ms > latest) latest = ms
    }
    latestPluginReleaseMs = latest || undefined
  }
  return latestPluginReleaseMs
}

const HAS_TIMEZONE = /[zZ]$|[+-]\d{2}:?\d{2}$/

/** 时间转毫秒时间戳；无时区的按 UTC+8 解析，与源文件的写法一致 */
function toMs(raw: unknown): number | undefined {
  if (raw instanceof Date) {
    const ms = raw.getTime()
    return Number.isNaN(ms) ? undefined : ms
  }
  if (typeof raw !== 'string' || raw.trim() === '') return undefined
  const value = raw.trim()
  const ms = new Date(HAS_TIMEZONE.test(value) ? value : `${value} UTC+8`).getTime()
  return Number.isNaN(ms) ? undefined : ms
}
