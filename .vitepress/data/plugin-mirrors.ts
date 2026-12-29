import { buildCommunityDownloadUrl } from '../theme/components/market-plugins/plugin-utils.ts'
import type { RawPlugin } from './plugin-source.ts'

/** 仅探测社区独立采集的安装包、迁移仓库与 Gitee 源。多个 Zotero 版本共用一个安装包。 */
export async function resolvePluginMirrors(
  plugins: RawPlugin[],
  available = async (url: string) =>
    (await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(4000) })).ok,
) {
  const packages = new Map<string, { aliases: string[]; releases: RawPlugin['releases'] }>()
  for (const { repo, aliases = [], releases } of plugins) {
    for (const release of releases) {
      if (
        !aliases.length &&
        !release.assetId &&
        !release.xpiDownloadUrl?.github?.startsWith('https://gitee.com/')
      )
        continue
      const url = buildCommunityDownloadUrl(repo, release)
      if (!url) continue
      if (!packages.has(url)) packages.set(url, { aliases, releases: [] })
      packages.get(url)!.releases.push(release)
    }
  }

  // 限制对镜像站的并发访问，探测失败时仍可从作者源下载。
  const pending = packages.entries()
  async function worker() {
    for (const [url, { aliases, releases }] of pending) {
      const candidates = [
        url,
        ...aliases.map((repo) => buildCommunityDownloadUrl(repo, releases[0])),
      ]
      let mirror: string | null = null
      for (const candidate of candidates) {
        if (candidate && (await available(candidate).catch(() => false))) {
          mirror = candidate
          break
        }
      }
      for (const release of releases) release.communityMirror = mirror
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
}
