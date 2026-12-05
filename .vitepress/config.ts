import { defineConfig } from 'vitepress'
import { head } from './config/head.ts'
import { locales } from './config/locales.ts'
import { markdown } from './config/markdown.ts'
import { themeConfig } from './config/theme-config.ts'
import { srcExclude as blogSrcExclude, rewrites as blogRewrites } from './node/blog/index.ts'
import { feed } from './node/feed.ts'
import { transformGitPageData } from './node/git/index.ts'
import {
  srcExclude as styleSrcExclude,
  rewrites as styleRewrites,
} from './node/market-styles/index.ts'
import { applyPageLastUpdated } from './node/page-lastmod.ts'
import { attachPageHead, attachSEOPageMeta } from './node/seo.ts'
import { recordPage } from './node/site-index.ts'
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

  transformPageData(pageData, ctx) {
    // 页面更新时间要早于其余片段：SEO 的 dateModified 与索引都直接读它。
    // 它随页面载荷下发客户端，并由 VitePress 写入 sitemap 的 lastmod
    transformGitPageData(pageData)
    applyPageLastUpdated(pageData)
    attachSEOPageMeta(pageData, ctx)
    recordPage(pageData)
  },

  // canonical / og / hreflang / JSON-LD
  transformHead: attachPageHead,

  ignoreDeadLinks: [/^https?:\/\/localhost/],

  // 订阅源在页面全部编译完后才写盘；sitemap 的 `<lastmod>` 由 `transformItems` 填（见 node/sitemap.ts）
  async buildEnd(config) {
    await feed(config)
  },
  vite,

  sitemap: {
    hostname: 'https://zotero-chinese.com',
    transformItems,
  },
})
