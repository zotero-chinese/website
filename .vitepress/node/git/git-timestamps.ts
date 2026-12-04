import type { SiteConfig } from 'vitepress'
import type { Translator } from '../market-translators/data/translators.data.ts'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { getTransformedPlugins } from '../market-plugins/data/plugin-data.ts'

/**
 * 参与统计的 git 仓库（相对源目录），顺序必须由深到浅：
 * 子模块文件也在 `src/` 下，主仓库排前会先认领走它们。
 */
const REPOSITORIES = ['repos/styles', 'repos/blog', 'repos/wiki', '.'] as const

type CacheTimestamps = (root: string, pathspec?: string[]) => Promise<void>
type ReadTimestamp = (file: string) => Promise<number>

/** 统一成正斜杠，Windows 下 git 与 VitePress 均以正斜杠识路径 */
function slash(file: string): string {
  return file.split(path.sep).join('/')
}

/**
 * 批量获取源文件的最近提交时间，返回「绝对路径 → 毫秒时间戳」。
 *
 * `cacheAllGitTimestamps` 会重置全局缓存，故须逐个仓库「预填充 → 立即读取」交替进行，
 * 否则只有最后一个仓库能命中缓存。
 */
export async function collectGitTimestamps(
  srcDir: string,
  files: string[],
  cacheAllGitTimestamps: CacheTimestamps,
  getGitTimestamp: ReadTimestamp,
): Promise<Map<string, number>> {
  const timestamps = new Map<string, number>()
  const pending = [...new Set(files.map(slash))]

  for (const dir of REPOSITORIES) {
    const root = slash(path.resolve(srcDir, dir))
    const owned = pending.filter((file) => file.startsWith(`${root}/`))
    if (!owned.length) continue

    // 子模块未初始化时 `git rev-parse` 抛错，跳过即可
    try {
      await cacheAllGitTimestamps(root, [':(glob)**/*.md'])
    } catch {
      continue
    }

    for (const file of owned) {
      const ts = await getGitTimestamp(file)
      if (ts > 0) timestamps.set(file, ts)
    }

    // 否则主仓库那一轮会重复处理子模块文件，缓存未命中后逐个 spawn `git log`
    for (const file of owned) pending.splice(pending.indexOf(file), 1)
  }

  return timestamps
}

/**
 * 为动态数据驱动的页面（插件详情页、转换器详情页及对应列表页）提取精确更新时间，
 * 避免它们在 sitemap 中全部共享动态路由模板文件的 git 提交时间。
 */
function buildDynamicTimestamps(): Map<string, number> {
  const map = new Map<string, number>()

  const toMs = (raw?: string): number | undefined => {
    if (!raw) return undefined
    const ms = new Date(raw).getTime()
    return Number.isNaN(ms) ? undefined : ms
  }

  let latestPluginMs = 0
  for (const plugin of getTransformedPlugins()) {
    const ms = toMs(plugin.releases[0]?.releaseDate)
    if (!ms) continue
    map.set(`plugins/${plugin.repo}`, ms)
    map.set(`en/plugins/${plugin.repo}`, ms)
    if (ms > latestPluginMs) latestPluginMs = ms
  }
  if (latestPluginMs) {
    map.set('plugins/', latestPluginMs)
    map.set('en/plugins/', latestPluginMs)
  }

  const dashPath = path.resolve('.vitepress/node/market-translators/data/raw/dashboard.json')
  if (existsSync(dashPath)) {
    try {
      const dash = JSON.parse(readFileSync(dashPath, 'utf8')) as Record<string, Translator>
      let latestTransMs = 0
      for (const translator of Object.values(dash)) {
        const ms = toMs(translator.header?.lastUpdated)
        const id = translator.header?.translatorID
        if (!ms || !id) continue
        map.set(`translators/${id}`, ms)
        if (ms > latestTransMs) latestTransMs = ms
      }
      if (latestTransMs) {
        map.set('translators/', latestTransMs)
        map.set('en/translators/', latestTransMs)
      }
    } catch {}
  }

  return map
}

/**
 * 为 sitemap 的每个 `<url>` 回填 `<lastmod>`，返回写入条数。
 *
 * 不用 `lastUpdated`：那会在页脚多出「最后更新」UI，且只覆盖主仓库。
 */
export async function applySitemapLastmod(
  config: SiteConfig,
  cacheAllGitTimestamps: CacheTimestamps,
  getGitTimestamp: ReadTimestamp,
): Promise<number> {
  if (!config.sitemap?.hostname) return 0

  const sitemapPath = path.join(config.outDir, 'sitemap.xml')
  if (!existsSync(sitemapPath)) return 0

  const xml = readFileSync(sitemapPath, 'utf8')
  // 已有 lastmod 说明 VitePress 自己写了，避免重复
  if (xml.includes('<lastmod>')) return 0

  // 复刻 generateSitemap 的「源文件 → URL」映射；key 保持未编码形式，
  // 与回填时对 `loc` 做 decodeURI 的行为对应
  const sourceByUrl = new Map<string, string>()
  for (const page of config.pages) {
    const rewritten = config.rewrites.map[page] ?? page
    const url = rewritten
      .replace(/(^|\/)index\.md$/, '$1')
      .replace(/\.md$/, config.cleanUrls ? '' : '.html')
    // key 需与 collectGitTimestamps 一致，统一为正斜杠
    sourceByUrl.set(url, slash(path.resolve(config.srcDir, page)))
  }

  const timestamps = await collectGitTimestamps(
    config.srcDir,
    [...sourceByUrl.values()],
    cacheAllGitTimestamps,
    getGitTimestamp,
  )
  // 动态路由页面的时间来自数据本身，优先级高于模板文件的提交时间
  const dynamicTimestamps = buildDynamicTimestamps()
  if (!timestamps.size && !dynamicTimestamps.size) return 0

  let written = 0
  const patched = xml.replace(/<url>([\s\S]*?)<\/url>/g, (block, inner: string) => {
    const loc = /<loc>([^<]+)<\/loc>/.exec(inner)?.[1]
    if (!loc) return block
    // `loc` 经百分号编码（样式名含中文与括号），先解码才能与源文件路径对齐
    let url = loc.replace(/^https?:\/\/[^/]+/, '').replace(/^\//, '')
    try {
      url = decodeURI(url)
    } catch {
      return block
    }
    const source = sourceByUrl.get(url)
    const ts = dynamicTimestamps.get(url) ?? (source && timestamps.get(source))
    if (!ts) return block
    written++
    // schema 要求 lastmod 紧跟 loc，位于 changefreq / priority 之前
    const withLastmod = inner.replace(
      /<\/loc>/,
      `</loc><lastmod>${new Date(ts).toISOString()}</lastmod>`,
    )
    return `<url>${withLastmod}</url>`
  })

  if (written) writeFileSync(sitemapPath, patched)
  return written
}
