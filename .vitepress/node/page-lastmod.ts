import type { PageData } from 'vitepress'
import { sitePageTimestamp } from './git/git.ts'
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

  // Git 更新日志来自真实提交（样式的批量格式化提交由 `page-git` 另行处理），
  // 比数据里手写的日期更可靠，因此优先；
  // 转换器的 Git 数据由 `trends` 合成，没有时退回数据里的更新时间
  const translator = pageData.params?.translator as Translator | undefined
  pageData.lastUpdated =
    pageData.git?.changelog?.[0]?.time ??
    toMs(translator?.header?.lastUpdated) ??
    sitePageTimestamp(pageData)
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
