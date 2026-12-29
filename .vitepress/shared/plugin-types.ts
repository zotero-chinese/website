/** 插件市场的数据契约：索引页、详情页与构建期数据源共用 */

export interface PluginDisclosure {
  pricing: ('free' | 'freemium' | 'subscription' | 'one-time' | 'usage-based' | 'other')[]
  openSource: 'open' | 'partial' | 'closed'
  pricingNotes: string
}

export interface PluginInfoBase {
  disclosure?: PluginDisclosure
  nameZh?: string
  summaryZh?: string
  keywords?: string[]
  /**
   * 插件仓库
   *
   * 例如：northword/zotero-format-metadata
   *
   * 注意前后均无 `/`
   */
  repo: string
  tags: PluginTagType[]
}

export interface PluginAuthor {
  name: string
  url: string
  avatar: string
}

/** 索引页使用的精简插件信息 */
export interface PluginInfo extends PluginInfoBase {
  name: string
  /** 全部发布版声明兼容的 Zotero 版本号（去重、升序） */
  zoteroVersions: string[]
  /** 插件最新发布的时间（ISO 8601）；无 release 时为空字符串 */
  lastUpdated: string
  description: string
  stars: number
  author: PluginAuthor
}

/** 详情页使用的完整插件信息（来自静态 JSON） */
export interface PluginFullInfo extends PluginInfoBase {
  name: string
  releases: ReleaseInfo[]
  /** 插件最新发布的时间（ISO 8601）；无 release 时为空字符串 */
  lastUpdated: string
  description: string
  stars: number
  author: PluginAuthor
}

export interface ReleaseInfo {
  /** 构建时已确认的镜像地址。null 表示尚未同步，未检查的版本按常规路径生成。 */
  communityMirror?: string | null
  /** 当前发布版声明兼容的 Zotero 版本，多个时以 `,` 分隔 */
  targetZoteroVersion: string
  /** `git.tag_name`，部分带 `v` 前缀 */
  tagName: string
  /** 插件 ID，自 XPI 中提取 */
  id: string
  /** 插件版本，自 XPI 中提取 */
  xpiVersion: string
  /**
   * 各镜像的下载地址（权威数据）。
   *
   * 注意：`github` 键的值不一定是 GitHub 链接（如部分插件为 Gitee 直链），
   * 因此必须原样保留，不能按固定格式推导。
   */
  xpiDownloadUrl?: Record<string, string>
  /** xpi 文件名，仅当 `xpiDownloadUrl` 缺失时用于兜底推导 GitHub 系列链接 */
  xpiFileName?: string
  releaseDate: string
  minZoteroVersion: string
  maxZoteroVersion: string

  name?: string
  description?: string
}

/**
 * 插件标签
 */
export type PluginTagType =
  // 推荐列表
  | 'favorite'
  // 条目元数据维护
  | 'metadata'
  // UI相关
  | 'interface'
  // 附件管理相关
  | 'attachment'
  // 笔记增强
  | 'notes'
  // 阅读器增强
  | 'reader'
  // 效率增强、生产力工具
  | 'productivity'
  // 可视化、文库分析
  | 'visualization'
  // 第三方软件集成
  | 'integration'
  // ai
  | 'ai'
  // 字处理软件集成或增强
  | 'writing'
  // 开发者工具
  | 'developer'
  // 其他
  | 'others'
  | 'utility'
