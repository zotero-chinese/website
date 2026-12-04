import type { SiteConfig } from 'vitepress'
import { feed } from './feed.ts'
import { sitemapLastmod } from './git/index.ts'

/**
 * 构建结束后的站点级产物。
 *
 * 顺序不能颠倒：RSS 生成时会预热 wiki 子模块的 git 时间戳缓存，
 * sitemap 的 lastmod 回填可以直接复用，否则要再遍历一遍仓库。
 */
export async function buildEnd(config: SiteConfig) {
  await feed(config)

  const lastmodCount = await sitemapLastmod(config)
  console.log(`🎉 sitemap lastmod: ${lastmodCount} 条`)
}
