/**
 * 站点顶部横幅（构建期由 `data/banner-source.ts` 生成）的单条展示项。
 *
 * 构建期与浏览器端共用：loader 返回它，`Banner.vue` 消费它。
 * 有效期在构建期判定并消费完毕，故条目不再携带时间字段：客户端拿到即展示。
 */
export interface BannerItem {
  /** 稳定 ID，用于记录用户已关闭的条目 */
  id: string
  /** 条目的来源，决定横幅配色 */
  type: 'announcement' | 'blog'
  /** 展示文本：公告正文或博文标题 */
  text: string
  /** 英文页面可使用单独的公告文案 */
  textEn?: string
  /** 博文链接或公告原文链接 */
  url?: string
}
