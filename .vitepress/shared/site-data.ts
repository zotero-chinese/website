import type { BannerItem } from './banner.ts'
import type { PluginInfo } from './plugin-types.ts'
import type { StyleSummary } from './style-types.ts'
import type { TranslatorLittle } from './translator-types.ts'

/** 「插件仓库 → 文档页」映射的条目 */
export interface PluginDoc {
  /** 插件仓库，统一小写 */
  repo: string
  /** 如 /user-guide/plugins/better-notes */
  url: string
  /** 一级标题，缺省用文件名 */
  title: string
}

export interface BlogPost {
  title: string
  url: string
  date: {
    /** 发布当天 0 点（UTC+8）的毫秒时间戳，用于排序与按天比较 */
    time: number
    /** 展示用的中文日期 */
    string: string
  }
}

export interface PluginStoreData {
  plugins: PluginInfo[]
  docs: PluginDoc[]
}

export interface TranslatorsData {
  translators: TranslatorLittle[]
  allItemTypes: string[]
}

export interface ChartsData {
  components: Array<Record<string, any>>
  [key: string]: unknown
}

export interface SiteData {
  plugins: PluginStoreData
  banner: BannerItem[]
  styles: StyleSummary[]
  translators: TranslatorsData
  charts: ChartsData
  blog: BlogPost[]
}

export type SiteDataKey = keyof SiteData

/** 稳定 JSON 文件名；位于 `/site-data/` 下（不在 `/assets/*` 的长期缓存规则内） */
export const SITE_DATA_FILES: Record<SiteDataKey, string> = {
  plugins: 'plugins.json',
  banner: 'banner.json',
  styles: 'styles.json',
  translators: 'translators.json',
  charts: 'charts.json',
  blog: 'blog.json',
}
