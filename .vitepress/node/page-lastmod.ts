import type { PageData } from 'vitepress'
import { sitePageTimestamp } from './git/git.ts'
import type { PluginFullInfo } from './market-plugins/data/plugin-data.ts'
import { getTransformedPlugins } from './market-plugins/data/plugin-data.ts'
import type { Translator } from './market-translators/data/translators.data.ts'

/**
 * 写入页面的更新时间。
 *
 * 这是 `pageData.lastUpdated` 的唯一来源：写进 `pageData` 后会随页面载荷下发到客户端
 * （列表页用它显示数据时间），并由 VitePress 写入 sitemap 的 `<lastmod>` 与订阅源，
 * 因此 `site-index` 只需读取该字段，不再各自推导。
 *
 * 页面时间一律取自 `pageData` 本身：Git 数据、页面参数或前置数据。整理好的市场数据
 * 只经由这两种渠道进入页面（例如转换器的更新时间在 `header.lastUpdated` 里），
 * 这里不再自己读数据文件。
 */
export function applyPageLastUpdated(pageData: PageData): void {
  // 与 VitePress 的约定一致：`lastUpdated: false` 关闭该页的时间，显式给定日期则直接用
  const override = pageData.frontmatter.lastUpdated
  if (override === false) return
  if (override instanceof Date) {
    pageData.lastUpdated = override.getTime()
    return
  }

  // 数据驱动的页面（插件、转换器的详情页与插件列表页）没有自己的 Git 历史，时间取自数据；
  // 其余页面先用更新日志的首条（最近一次提交），最后才查主仓库的提交时间
  pageData.lastUpdated =
    dataPageLastUpdated(pageData) ??
    pageData.git?.changelog?.[0]?.time ??
    sitePageTimestamp(pageData)
}

/**
 * 数据驱动的页面时间。
 *
 * 一个动态路由模板文件承载数百个页面，查模板文件的提交时间会让这些页面共用同一个值，
 * 这些页面的内容实际随上游数据变化，因此时间取自数据本身。
 */
function dataPageLastUpdated(pageData: PageData): number | undefined {
  const plugin = pageData.params?.plugin as PluginFullInfo | undefined
  if (plugin) return toMs(plugin.lastUpdated)

  // 转换器的更新日志由 `trends` 合成，比数据里的更新时间精确，没有时才退回
  const translator = pageData.params?.translator as Translator | undefined
  if (translator?.header) {
    return pageData.git?.changelog?.[0]?.time ?? toMs(translator.header.lastUpdated)
  }

  return latestForList(pageData.filePath)
}

/** 插件列表页的源文件，更新时间取全部插件里最新的一次发布 */
const PLUGIN_LIST_PAGES = new Set(['plugins/index.md', 'en/plugins/index.md'])

/** 列表页的更新时间备忘：数据是构建期常量，算一次即可 */
let latestPluginRelease: number | undefined

/** 全部插件里最新的一次发布 */
function latestForList(filePath: string): number | undefined {
  if (!PLUGIN_LIST_PAGES.has(filePath)) return undefined
  if (latestPluginRelease === undefined) {
    let latest = 0
    for (const plugin of getTransformedPlugins()) {
      const ms = toMs(plugin.lastUpdated)
      if (ms && ms > latest) latest = ms
    }
    latestPluginRelease = latest || undefined
  }
  return latestPluginRelease
}

const HAS_TIMEZONE = /[zZ]$|[+-]\d{2}:?\d{2}$/

/**
 * 时间转毫秒时间戳。
 *
 * 无时区的日期按 UTC+8 解析，与源文件里的写法一致；`Date` 实例一并接受。
 */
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
