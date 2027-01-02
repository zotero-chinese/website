import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { SiteData, SiteDataKey } from '../shared/site-data.ts'
import { SITE_DATA_FILES } from '../shared/site-data.ts'
import { buildBannerItems } from '../data/banner-source.ts'
import { loadBlogPosts } from '../data/blog-source.ts'
import { loadCharts } from '../data/charts-source.ts'
import { loadPluginDocs } from '../data/plugin-doc-source.ts'
import { readRawPlugins, toPluginSummary, transformPlugins } from '../data/plugin-source.ts'
import { loadStyleSummaries } from '../data/style-source.ts'
import { loadTranslators } from '../data/translator-source.ts'

const siteDataOut = path.resolve('src/public/site-data')

let pending: Promise<SiteData> | undefined

/** 在构建期聚合各数据源；客户端只按需 fetch 对应 JSON，不进入 JS chunk */
export function ensureSiteData(): Promise<SiteData> {
  pending ??= buildSiteData()
  return pending
}

export async function buildSiteData(): Promise<SiteData> {
  const blog = loadBlogPosts()
  const [translators, charts] = await Promise.all([loadTranslators(), loadCharts()])

  return {
    plugins: {
      plugins: transformPlugins(readRawPlugins()).map(toPluginSummary),
      docs: loadPluginDocs(),
    },
    banner: buildBannerItems(blog),
    styles: loadStyleSummaries(),
    translators,
    charts,
    blog,
  }
}

/** 把稳定 JSON 写入 Vite 的 publicDir；内容变化只影响这些文件，不影响 JS chunk 哈希 */
export function writeSiteData(data: SiteData): void {
  rmSync(siteDataOut, { recursive: true, force: true })
  mkdirSync(siteDataOut, { recursive: true })

  for (const key of Object.keys(SITE_DATA_FILES) as SiteDataKey[]) {
    writeFileSync(path.join(siteDataOut, SITE_DATA_FILES[key]), JSON.stringify(data[key]))
  }

  console.log(`📦 Generated ${Object.keys(SITE_DATA_FILES).length} site data files`)
}
