/**
 * 索引页使用的精简样式信息。
 *
 * 完整数据（含 citations/bibliography 等详情字段）由 dataAssets 插件
 * 生成到 `public/styles-data/<key>.json`，按需 fetch。
 */
export interface StyleSummary {
  /** 样式目录名，也用作详情页 URL 的一部分 */
  dir: string
  /** 样式文件名 */
  file: string
  title: string
  id: string
  summary?: string
  citation_format?: string
  field: string[]
  updated?: string
  tags?: string[]
  /** 完整数据 JSON 的文件 key（FNV-1a 64 位哈希） */
  key: string
}
