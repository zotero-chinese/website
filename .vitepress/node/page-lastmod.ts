import type { PageData } from 'vitepress'
import { sitePageTimestamp } from './git/git.ts'
import { getUpdateTime } from '../data/plugin-update-time.ts'
import type { PluginFullInfo } from '../shared/plugin-types.ts'
import type { Translator } from '../shared/translator-types.ts'

/**
 * 写入页面的更新时间，`pageData.lastUpdated` 的唯一来源。
 *
 * 时间只取自 `pageData` 本身，不读数据文件；写入后由 VitePress 带进页面载荷、sitemap
 * 的 `<lastmod>` 与订阅源，下游只读该字段。
 */
export function applyPageLastUpdated(pageData: PageData): void {
  // 与 VitePress 的约定一致：`lastUpdated: false` 关闭该页的时间，显式给定日期则直接用
  const override = pageData.frontmatter.lastUpdated
  if (override === false) return
  if (override instanceof Date) {
    pageData.lastUpdated = override.getTime()
    return
  }

  // 插件详情页由模板文件渲染，拿不到自己的提交，时间取自插件数据
  const plugin = pageData.params?.plugin as PluginFullInfo | undefined
  if (plugin) {
    pageData.lastUpdated = toMs(plugin.lastUpdated) ?? sitePageTimestamp(pageData)
    return
  }

  // 插件列表页展示的是插件数据的抓取时间
  if (PLUGIN_LIST_PAGES.has(pageData.filePath)) {
    pageData.lastUpdated = getUpdateTime() ?? sitePageTimestamp(pageData)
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

const PLUGIN_LIST_PAGES = new Set(['plugins/index.md', 'en/plugins/index.md'])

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
