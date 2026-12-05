/**
 * 站点顶部横幅（构建期由 `data/banner.data.ts` 生成）的单条展示项。
 *
 * 有效期在构建期判定并消费完毕，故条目不再携带时间字段：客户端拿到即展示。
 */
export interface BannerItem {
  /** 稳定 ID，用于记录用户已关闭的条目 */
  id: string
  /** 条目的来源，决定横幅配色 */
  type: 'announcement' | 'blog'
  /** 展示文本：公告正文或博文标题 */
  text: string
  /** 博文链接；公告没有链接 */
  url?: string
}

/** 人工维护的公告或贺词，起止日期必填，按北京时间自然日 */
export interface Announcement {
  text: string
  /** 生效日期，ISO 8601 格式: '2026-01-01'，当天 0 点（UTC+8）起展示 */
  startDate: string
  /** 失效日期，ISO 8601 格式: '2026-01-31'，当天 24 点（UTC+8）止展示 */
  endDate: string
}
