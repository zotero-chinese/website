import type { Announcement, BannerItem } from '../shared/banner.ts'
import { defineLoader } from 'vitepress'
import blogLoader from './blog.data.ts'

/** 只展示近 7 天（7 × 24h）内发布的博文 */
const BLOG_WINDOW_MS = 7 * 24 * 60 * 60 * 1000
/** 一天 */
const DAY_MS = 24 * 60 * 60 * 1000
/** 北京时间（UTC+8）相对 UTC 的偏移，用于把自然日换算成时刻 */
const UTC8_OFFSET = '+08:00'

/** 人工维护的公告或贺词，起止日期必填，按北京时间自然日 */
const announcements = [
  {
    text: '🎉 新年快乐！Zotero 中文社区祝全球学者万事如意，阖家幸福！🎊',
    startDate: '2026-02-13',
    endDate: '2026-02-21',
  },
  // 在这里添加更多公告或贺词
  // {
  //   text: '📢 公告内容...',
  //   startDate: '2026-02-01',
  //   endDate: '2026-02-28',
  // },
] as const satisfies readonly Announcement[]

declare const data: BannerItem[]
export { data }

/**
 * 顶部横幅的数据源：近期博文 + 人工公告，构建期合并并过滤「当前有效」的条目。
 *
 * 有效期在构建期判定，过期、未生效与 draft 条目一律不进客户端产物，客户端
 * 拿到即展示，不做任何时间判断。
 *
 * `load()` 复用 `blog.data.ts` 的 loader（draft 过滤、UTC+8 日期解析、url
 * 规范化），因此博文 Markdown 会被两个 loader 各读一遍；loader 之间无法通过
 * `import { data }` 共享已解析数据，这里选择重复读取几个小文件以换取解析逻辑
 * 单一来源。`watch` 需自行声明博文 glob 供 dev 热更新使用（相对本文件目录）。
 */
export default defineLoader({
  watch: ['../../src/repos/blog/posts/!(_template|index).md'],
  async load(): Promise<BannerItem[]> {
    const now = Date.now()

    const posts: BannerItem[] = (await blogLoader.load())
      .filter(({ date }) => date.time <= now && date.time > now - BLOG_WINDOW_MS)
      .map(({ title, url, date }) => ({
        id: `blog-${date.time}`,
        type: 'blog',
        text: title,
        url,
      }))

    const currentAnnouncements = announcements
      .map((announcement) => toBannerItem(announcement, now))
      .filter((item): item is BannerItem => item !== undefined)

    return [...posts, ...currentAnnouncements]
  },
})

/** 把公告按构建时刻筛掉未生效/已过期的，剩余转换为展示项 */
function toBannerItem(announcement: Announcement, now: number): BannerItem | undefined {
  const start = dayStart(announcement.startDate)
  const end = dayStart(announcement.endDate)
  // 结束日期当天整天有效，故与「次日 0 点」比较
  if (now < start || now >= end + DAY_MS) return undefined

  return {
    id: `announcement-${announcement.startDate}`,
    type: 'announcement',
    text: announcement.text,
  }
}

/** 北京时间某自然日的 0 点（毫秒时间戳） */
function dayStart(date: string): number {
  return +new Date(`${date}T00:00:00${UTC8_OFFSET}`)
}
