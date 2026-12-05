import type { PageData } from 'vitepress'
import { sitePageTimestamp } from './git/git.ts'
import type { PluginFullInfo } from './market-plugins/data/plugin-data.ts'
import { updateTimeMs } from './market-plugins/data/update-time.ts'
import type { Translator } from './market-translators/data/translators.data.ts'

/** 写入页面的更新时间，`pageData.lastUpdated` 的唯一来源 */
export function applyPageLastUpdated(pageData: PageData): void {
  const override = pageData.frontmatter.lastUpdated
  if (override === false) return
  if (override instanceof Date) {
    pageData.lastUpdated = override.getTime()
    return
  }

  // 插件详情页由模板文件渲染，时间取自插件数据
  const plugin = pageData.params?.plugin as PluginFullInfo | undefined
  if (plugin) {
    pageData.lastUpdated = toMs(plugin.lastUpdated) ?? sitePageTimestamp(pageData)
    return
  }

  // 插件列表页展示的是数据的抓取时间
  if (PLUGIN_LIST_PAGES.has(pageData.filePath)) {
    pageData.lastUpdated = updateTimeMs() ?? sitePageTimestamp(pageData)
    return
  }

  const translator = pageData.params?.translator as Translator | undefined
  pageData.lastUpdated =
    pageData.git?.changelog?.[0]?.time ??
    toMs(translator?.header?.lastUpdated) ??
    sitePageTimestamp(pageData)
}

const PLUGIN_LIST_PAGES = new Set(['plugins/index.md', 'en/plugins/index.md'])

const HAS_TIMEZONE = /[zZ]$|[+-]\d{2}:?\d{2}$/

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
