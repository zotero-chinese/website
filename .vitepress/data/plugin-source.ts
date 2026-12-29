/* eslint-disable no-console */
/**
 * 插件数据的读取与转换（build 期）。索引页只下发精简后的 `PluginInfo`，
 * 完整数据由 vite 插件生成到 `src/public/plugin-data/<repo>.json` 供详情页按需 fetch。
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { LATEST_ZOTERO_VERSION } from '../shared/plugin-constants.ts'
import type {
  PluginAuthor,
  PluginDisclosure,
  PluginFullInfo,
  PluginInfo,
  PluginTagType,
  ReleaseInfo,
} from '../shared/plugin-types.ts'

export const pluginsLocalPath = path.resolve('.vitepress/data/raw/plugins.json')
// eslint-disable-next-line unused-imports/no-unused-vars
export const pluginsRemotePath =
  'https://raw.githubusercontent.com/zotero-chinese/zotero-plugins/gh-pages/dist/plugins.json'

export interface RawPlugin {
  aliases?: string[]
  disclosure?: PluginDisclosure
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
  assetId?: number | string
  communityMirror?: string | null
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
export function readRawPlugins(): RawPlugin[] {
  if (!existsSync(pluginsLocalPath)) {
    console.log('Local plugins.json not found, will use empty data')
    return []
  }
  return JSON.parse(readFileSync(pluginsLocalPath).toString()) as RawPlugin[]
}

/**
 * 对原始数据做统一转换：
 * - 移除网站侧无用的 `star` 字段
 * - 增强 tags（favorite 标记）
 * - 按 xpiVersion 合并 releases，并按发布时间降序排序
 * - 删除 release 的 name/description
 * - 各镜像下载地址原样保留（可能为 Gitee 直链等非 GitHub 格式），
 *   同时提取 xpi 文件名作为下载链接缺失时的兜底
 */
export function transformPlugins(raw: RawPlugin[]): PluginFullInfo[] {
  return raw.map((p) => {
    const releases = mergeReleasesByXpiVersion(p.releases)
      .map((r) => {
        // 各镜像下载地址原样保留：`github` 键的值可能是 Gitee 直链等非 GitHub 链接，
        // 无法按固定格式推导，必须以数据为准；仅提取文件名作为无 URL 时的兑底
        const urls = r.xpiDownloadUrl
        const anyUrl = urls && Object.values(urls).find((u) => u)
        const xpiFileName = anyUrl ? anyUrl.split('/').pop()! : ''
        return {
          id: r.id,
          xpiVersion: r.xpiVersion,
          targetZoteroVersion: r.targetZoteroVersion,
          tagName: r.tagName,
          communityMirror: r.communityMirror,
          releaseDate: r.releaseDate,
          minZoteroVersion: r.minZoteroVersion,
          maxZoteroVersion: r.maxZoteroVersion,
          ...(urls && Object.keys(urls).length > 0 ? { xpiDownloadUrl: urls } : {}),
          ...(xpiFileName ? { xpiFileName } : {}),
        } as ReleaseInfo
      })
      // 数据源不保证按发布时间排序，这里统一按发布时间降序排列，
      // 保证 `releases[0]` 即最新版本（下载弹窗、lastUpdated 等也依赖此顺序）
      .sort((a, b) => +new Date(b.releaseDate) - +new Date(a.releaseDate))

    return {
      repo: p.repo,
      name: p.name,
      nameZh: p.nameZh,
      summaryZh: p.summaryZh,
      keywords: p.keywords,
      disclosure: p.disclosure,
      description: p.description,
      stars: p.stars ?? p.star ?? 0,
      author: normalizeAuthor(p.author, p.repo),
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
      lastUpdated: releases[0]?.releaseDate ?? '',
    }
  })
}

/**
 * 规范化插件作者信息。
 *
 * 插件数据由外部抓取器生成，部分插件（例如没有可读取仓库元数据的插件）可能没有
 * `author`。作者仍用于卡片展示、排序和筛选，因此使用仓库所有者作为可用的兜底值，
 * 避免单条异常数据导致整个插件商店崩溃。
 */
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

/** 提取索引页使用的精简数据：去掉版本、镜像与推荐标记 */
export function toPluginSummary(plugin: PluginFullInfo): PluginInfo {
  const zoteroVersions = new Set<string>()
  for (const release of plugin.releases) {
    for (const version of release.targetZoteroVersion.split(',')) {
      const trimmed = version.trim()
      if (trimmed) zoteroVersions.add(trimmed)
    }
  }

  return {
    repo: plugin.repo,
    name: plugin.name,
    nameZh: plugin.nameZh,
    summaryZh: plugin.summaryZh,
    keywords: plugin.keywords,
    disclosure: plugin.disclosure,
    description: plugin.description,
    stars: plugin.stars,
    author: plugin.author,
    tags: plugin.tags,
    zoteroVersions: [...zoteroVersions].sort((a, b) => Number(a) - Number(b)),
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
          // 部分插件声明的兼容上限高于已发布的 Zotero 主版本
          .filter((v) => v <= LATEST_ZOTERO_VERSION)
          .map(String)
          .join(',')
      }
    }

    result.push(merged)
  }

  return result
}
