import { defineConfig } from 'vitepress'
import { head } from './config/head.ts'
import { locales } from './config/locales.ts'
import { markdown } from './config/markdown.ts'
import { themeConfig } from './config/theme-config.ts'
import { srcExclude as blogSrcExclude, rewrites as blogRewrites } from './node/blog/index.ts'
import { feed } from './node/feed.ts'
import * as git from './node/git/index.ts'
import {
  srcExclude as styleSrcExclude,
  rewrites as styleRewrites,
} from './node/market-styles/index.ts'
import { attachPageHead, attachPageMeta } from './node/seo.ts'
import { transformItems } from './node/sitemap.ts'
import vite from './node/vite.ts'
import { rewrites as wikiRewrites, srcExclude as wikiSrcExclude } from './node/wiki/index.ts'

/**
 * 站点配置的组合根：声明式配置（`config/`）与各板块片段（`node/`）在此拼装。
 * 一个钩子常由多个板块各贡献一段（如 SEO + Git），板块之间不互相调用。
 */
export default defineConfig({
  srcDir: 'src',

  srcExclude: [
    '**/README.md',
    '**/readme.md',
    '**/AGENTS.md',
    '**/_template.md',
    ...wikiSrcExclude,
    ...styleSrcExclude,
    ...blogSrcExclude,
  ],

  rewrites: {
    ...wikiRewrites,
    ...styleRewrites,
    ...blogRewrites,
  },

  cleanUrls: true,

  locales,

  themeConfig,

  head,

  markdown,

  // SEO 生成每页唯一的 title / description，随后挂载 Git 信息供页脚渲染
  transformPageData(pageData, ctx) {
    attachPageMeta?.(pageData, ctx)
    git.transformPageData(pageData)
  },

  // canonical / og / hreflang / JSON-LD
  transformHead: attachPageHead,

  ignoreDeadLinks: [/^https?:\/\/localhost/],

  // 顺序不可颠倒：RSS 会预热 wiki 的 git 时间戳缓存，lastmod 回填可直接复用
  async buildEnd(config) {
    await feed(config)

    const lastmodCount = await git.buildEnd(config)
    console.log(`🎉 sitemap lastmod: ${lastmodCount} 条`)
  },

  vite,

  sitemap: {
    hostname: 'https://zotero-chinese.com',
    transformItems,
  },
})
