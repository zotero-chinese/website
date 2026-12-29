import type { PluginLocaleData } from '@theme/locales/plugin-market.ts'
import type { ReleaseInfo } from '@shared/plugin-types.ts'

const COMMUNITY_ADDONS_MIRROR_BASE = 'https://ftp.zotero-chinese.com/addons'

interface PluginLike {
  name: string
  nameZh?: string
  description: string
  summaryZh?: string
}

interface ReleaseVersionLike {
  targetZoteroVersion: string
}

/** 根据当前语言获取插件展示名称 */
export function getPluginDisplayName(plugin: PluginLike, lang: string): string {
  return lang.startsWith('zh') ? plugin.nameZh || plugin.name : plugin.name
}

/** 根据当前语言获取插件简介 */
export function getPluginDescription(plugin: PluginLike, lang: string): string {
  return lang.startsWith('zh') ? plugin.summaryZh || plugin.description : plugin.description
}

/** 格式化单条 Release 的适用 Zotero 版本标题 */
export function formatTargetZoteroVersions(
  release: ReleaseVersionLike,
  locale: PluginLocaleData,
): string {
  return locale.downloadForZotero.replace(
    '{version}',
    release.targetZoteroVersion.replaceAll(',', ', '),
  )
}

/** 获取下载渠道按钮展示文案 */
export function getDownloadSourceLabel(source: string, locale: PluginLocaleData): string {
  if (source === 'community') return locale.communityDownload
  if (source === 'github') return locale.originalDownload
  return source
}

type DownloadRelease = Pick<
  ReleaseInfo,
  'tagName' | 'xpiVersion' | 'xpiFileName' | 'xpiDownloadUrl' | 'communityMirror'
>

/**
 * 构造 Zotero 中文社区自建 FTP 镜像直链：
 * `https://ftp.zotero-chinese.com/addons/<owner>/<repo>/<versionDir>/<fileName>`
 */
export function buildCommunityDownloadUrl(
  repo: string,
  release: DownloadRelease,
): string | undefined {
  if (!repo) return undefined
  const rawUrl =
    release.xpiDownloadUrl && Object.values(release.xpiDownloadUrl).find((u) => Boolean(u))
  const fileName = (release.xpiFileName || rawUrl?.split('/').pop() || '').split(/[?#]/)[0]
  if (!fileName) return undefined

  const isGitee = Boolean(release.xpiDownloadUrl?.github?.includes('gitee.com'))
  const useXpiVersion = isGitee || ['custom', 'latest', 'pre', ''].includes(release.tagName)
  const rawVersion = useXpiVersion ? release.xpiVersion : release.tagName
  if (!rawVersion) return undefined

  const versionDir = /^[vV]/.test(rawVersion) ? rawVersion : `v${rawVersion}`
  return `${COMMUNITY_ADDONS_MIRROR_BASE}/${repo}/${versionDir}/${fileName}`
}

/**
 * 获取某发布版本的全部下载渠道链接（优先包含中文社区镜像）。
 *
 * 优先使用数据中的原始地址（`github` 键的值可能是 Gitee 直链等，不能按固定格式推导）；
 * 仅当数据缺失时，才用 repo/tag/文件名兜底推导 GitHub 系列链接。
 */
export function buildPluginDownloadUrls(
  repo: string | undefined,
  release: DownloadRelease,
): Record<string, string> {
  if (!repo) return {}
  const result: Record<string, string> = {}

  const communityUrl =
    release.communityMirror === undefined
      ? buildCommunityDownloadUrl(repo, release)
      : release.communityMirror
  if (communityUrl) {
    result.community = communityUrl
  }

  if (release.xpiDownloadUrl && Object.keys(release.xpiDownloadUrl).length > 0) {
    const urls = { ...result, ...release.xpiDownloadUrl }
    // 采集数据也会为扇贝、Gitee 等站外地址拼接 GitHub 代理，实际返回 404。
    if (
      urls.ghProxy === `https://gh-proxy.org/${urls.github}` &&
      !/^https:\/\/(github\.com|raw\.githubusercontent\.com)\//.test(urls.github)
    )
      delete urls.ghProxy
    return urls
  }
  if (!release.xpiFileName) return result
  const github = `https://github.com/${repo}/releases/download/${release.tagName}/${release.xpiFileName}`
  return {
    ...result,
    github,
    ghProxy: `https://gh-proxy.org//${github}`,
    kgithub: `https://kkgithub.com/${repo}/releases/download/${release.tagName}/${release.xpiFileName}`,
  }
}

/** 统一使用 Asia/Shanghai 时区格式化发布日期，保证 SSR 与客户端水合一致 */
export function formatReleaseDate(dateStr: string | undefined, lang: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return new Intl.DateTimeFormat(lang.startsWith('en') ? 'en-US' : 'zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}
