import type { BannerItem } from '../shared/banner.ts'
import type { BlogPost } from '../shared/site-data.ts'
import { DAY_MS, parseSourceDate } from './blog-source.ts'

/** 只展示近 7 天内发布的博文 */
const BLOG_WINDOW_MS = 7 * DAY_MS

/** 人工维护的公告或贺词 */
export interface Announcement extends Pick<BannerItem, 'text' | 'textEn' | 'url'> {
  /** 生效日期，ISO 8601 格式: '2026-01-01'，当天 0 点（UTC+8）起展示 */
  startDate: string
  /** 失效日期，ISO 8601 格式: '2026-01-31'，当天 24 点（UTC+8）止展示 */
  endDate: string
}

export const announcements: readonly Announcement[] = [
  {
    text: '🎉 Zotero 11 正式发布，查看官方公告',
    textEn: '🎉 Zotero 11 is here! Read the release announcement',
    url: 'https://www.zotero.org/blog/zotero-11/',
    startDate: '2026-12-23',
    endDate: '2026-12-29',
  },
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
]

export function buildBannerItems(posts: BlogPost[], now = Date.now()): BannerItem[] {
  const recentPosts: BannerItem[] = posts
    .filter(({ date }) => date.time <= now && date.time > now - BLOG_WINDOW_MS)
    .map(({ title, url, date }) => ({
      id: `blog-${date.time}`,
      type: 'blog',
      text: title,
      url,
    }))

  const currentAnnouncements: BannerItem[] = announcements
    .filter(({ startDate, endDate }) => {
      // 起止日期按北京时间自然日，结束日期当天整天有效
      const startTime = parseSourceDate(startDate).getTime()
      const endTime = parseSourceDate(endDate).getTime() + DAY_MS
      return now >= startTime && now < endTime
    })
    .map(({ startDate, text, textEn, url }) => ({
      id: `announcement-${startDate}`,
      type: 'announcement',
      text,
      textEn,
      url,
    }))

  return [...recentPosts, ...currentAnnouncements]
}
