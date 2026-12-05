/* eslint-disable no-console */
/** 插件数据：`PluginInfo` 是索引页用的精简数据，完整数据由 dataAssets 生成到 `src/public/plugin-data/<repo>.json` */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { LATEST_ZOTERO_BETA_VERSION } from './constants.ts'

const pluginsLocalPath = path.resolve('.vitepress/node/market-plugins/data/raw/plugins.json')

export interface PluginInfoBase {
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
  /**
   * 插件名称
   */
  name: string
  /** 全部发布版声明兼容的 Zotero 版本号（去重、升序） */
  zoteroVersions: string[]
  /**
   * 插件最新发布的时间（ISO 8601），取自 releases 中最新的 releaseDate；
   * 无 release 时为空字符串
   */
  lastUpdated: string
  description: string
  stars: number
  author: PluginAuthor
}

/** 下载弹窗使用的完整插件信息（来自静态 JSON） */
export interface PluginFullInfo extends PluginInfoBase {
  name: string
  releases: ReleaseInfo[]
  lastUpdated: string
  description: string
  stars: number
  author: PluginAuthor
}

export interface ReleaseInfo {
  /** 当前发布版声明兼容的 Zotero 版本，多个时以 `,` 分隔 */
  targetZoteroVersion: string
  /** `git.tag_name`，部分带 `v` 前缀 */
  tagName: string
  /**
   * 插件 ID，自 XPI 中提取
   */
  id: string
  /**
   * 插件版本，自 XPI 中提取
   */
  xpiVersion: string
  /**
   * 各镜像的下载地址（权威数据）。
   *
   * 注意：`github` 键的值不一定是 GitHub 链接（如部分插件为 Gitee 直链），
   * 因此必须原样保留，不能按固定格式推导。
   */
  xpiDownloadUrl?: Record<string, string>
  /**
   * xpi 文件名，仅当 `xpiDownloadUrl` 缺失时用于兜底推导 GitHub 系列链接
   */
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

interface RawPlugin {
  nameZh?: string
  summaryZh?: string
  keywords?: string[]
  repo: string
  name: string
  description: string
  stars: number
  /**
   * @deprecated Please use stars instead.
   */
  star?: number
  // 部分数据源记录的插件没有 author 字段，转换时会使用仓库所有者作为兜底。
  author?: Partial<PluginAuthor> | null
  tags: PluginTagType[]
  recommended: boolean
  releases: Array<RawRelease>
}

interface RawRelease {
  targetZoteroVersion: string
  tagName: string
  xpiDownloadUrl?: Record<string, string>
  releaseDate: string
  id: string
  xpiVersion: string
  name?: string
  description?: string
  minZoteroVersion: string
  maxZoteroVersion: string
}

const fav = [
  'windingwind/zotero-pdf-translate',
  'windingwind/zotero-better-notes',
  'northword/zotero-format-metadata',
]

const fav4zh = ['l0o0/jasminum']

const fav4en = ['']

/** 读取本地原始插件数据（与 fetch-data 脚本产物一致） */
function readRawPlugins(): RawPlugin[] {
  if (!existsSync(pluginsLocalPath)) {
    console.log('Local plugins.json not found, will use empty data')
    return []
  }
  return JSON.parse(readFileSync(pluginsLocalPath).toString()) as RawPlugin[]
}

let cachedTransformedPlugins: PluginFullInfo[] | null = null

/** 构建期共享的转换结果（进程内缓存） */
export function getTransformedPlugins(): PluginFullInfo[] {
  if (!cachedTransformedPlugins) {
    cachedTransformedPlugins = transformPlugins(readRawPlugins())
  }
  return cachedTransformedPlugins
}

/** 转换原始数据：增强 tags、按 xpiVersion 合并 releases 并降序排列 */
function transformPlugins(raw: RawPlugin[]): PluginFullInfo[] {
  return raw.map((p) => {
    const releases = mergeReleasesByXpiVersion(p.releases)
      .map((r) => {
        // 镜像地址可能为 Gitee 直链，原样保留，仅提取文件名兜底
        const urls = r.xpiDownloadUrl
        const anyUrl = urls && Object.values(urls).find((u) => u)
        const xpiFileName = anyUrl ? anyUrl.split('/').pop()! : ''
        return {
          id: r.id,
          xpiVersion: r.xpiVersion,
          targetZoteroVersion: r.targetZoteroVersion,
          tagName: r.tagName,
          releaseDate: r.releaseDate,
          minZoteroVersion: r.minZoteroVersion,
          maxZoteroVersion: r.maxZoteroVersion,
          ...(urls && Object.keys(urls).length > 0 ? { xpiDownloadUrl: urls } : {}),
          ...(xpiFileName ? { xpiFileName } : {}),
        } as ReleaseInfo
      })
      // 数据源不保证排序，降序后 `releases[0]` 即最新
      .sort((a, b) => +new Date(b.releaseDate) - +new Date(a.releaseDate))

    return {
      repo: p.repo,
      name: p.name,
      nameZh: p.nameZh,
      summaryZh: p.summaryZh,
      keywords: p.keywords,
      description: p.description,
      stars: p.stars,
      author: normalizeAuthor(p.author, p.repo),
      lastUpdated: releases[0]?.releaseDate ?? '',
      tags: [
        ...(fav.includes(p.repo) ? ['favorite'] : []),
        ...(fav4zh.includes(p.repo) ? ['favorite_zh'] : []),
        ...(fav4en.includes(p.repo) ? ['favorite_en'] : []),
        ...(![...fav, ...fav4zh, ...fav4en].includes(p.repo) && p.recommended
          ? ['favorite_en']
          : []),
        ...(p.tags || []),
      ] as PluginInfo['tags'],
      releases,
    }
  })
}

/** 部分插件缺少 author，用仓库所有者兜底 */
function normalizeAuthor(
  author: Partial<PluginAuthor> | null | undefined,
  repo: string,
): PluginAuthor {
  const owner = repo.split('/')[0]?.trim() || 'Unknown author'
  const fallback = {
    name: owner,
    url: owner === 'Unknown author' ? '' : `https://github.com/${owner}`,
    avatar: owner === 'Unknown author' ? '' : `https://github.com/${owner}.png?size=100`,
  }

  return {
    name: typeof author?.name === 'string' && author.name.trim() ? author.name : fallback.name,
    url: typeof author?.url === 'string' && author.url ? author.url : fallback.url,
    avatar: typeof author?.avatar === 'string' && author.avatar ? author.avatar : fallback.avatar,
  }
}

/** 提取索引页使用的精简数据 */
export function toPluginSummary(plugin: PluginFullInfo): PluginInfo {
  const versions = new Set<string>()
  for (const release of plugin.releases) {
    for (const version of release.targetZoteroVersion.split(',')) {
      const trimmed = version.trim()
      if (trimmed) versions.add(trimmed)
    }
  }

  return {
    repo: plugin.repo,
    name: plugin.name,
    nameZh: plugin.nameZh,
    summaryZh: plugin.summaryZh,
    keywords: plugin.keywords,
    description: plugin.description,
    stars: plugin.stars,
    author: plugin.author,
    tags: plugin.tags,
    zoteroVersions: [...versions].sort((a, b) => Number(a) - Number(b)),
    lastUpdated: plugin.releases[0]?.releaseDate ?? '',
  }
}

function mergeReleasesByXpiVersion(releases: RawRelease[]): RawRelease[] {
  const groupByXpiVersion = new Map<string, RawRelease[]>()

  // 按xpiVersion分组
  for (const release of releases) {
    const key = release.xpiVersion
    if (!groupByXpiVersion.has(key)) {
      groupByXpiVersion.set(key, [])
    }
    groupByXpiVersion.get(key)!.push(release)
  }

  const result: RawRelease[] = []
  for (const [_xpiVersion, group] of groupByXpiVersion.entries()) {
    const merged = group[0]

    if (group.length > 1) {
      const versions = group
        .map((r) => Number.parseInt(r.targetZoteroVersion, 10))
        .filter((v) => !Number.isNaN(v))
        .sort((a, b) => a - b)

      if (versions.length > 0) {
        merged.targetZoteroVersion = versions
          // 部分插件的 strict_max_version 写得过大，导致网站上出现误导性的 Zotero 11
          .filter((v) => v <= LATEST_ZOTERO_BETA_VERSION)
          .map(String)
          .join(',')
      }
    }

    result.push(merged)
  }

  return result
}
