import { defineConfig } from 'vitepress'
import { head } from './config/head.ts'
import { markdown } from './config/markdown.ts'
import { nav, navEn } from './config/nav.ts'
import { sidebar } from './config/sidebar.ts'
import { locales } from './config/locales.ts'
import { themeConfig } from './config/theme-config.ts'
import { buildEnd } from './node/build-end.ts'
import { srcExclude as blogSrcExclude, rewrites as blogRewrites } from './node/blog/index.ts'
import { srcExclude as styleSrcExclude, rewrites as styleRewrites } from './node/market-styles/index.ts'
import {
  rewrites as wikiRewrites,
  srcExclude as wikiSrcExclude,
  withSearchRender,
} from './node/wiki/index.ts'
import { transformHead, transformPageData } from './node/seo.ts'
import { transformItems } from './node/sitemap.ts'
import vite from './node/vite.ts'

export default defineConfig({
  srcDir: 'src',

  srcExclude: [
    // '**/README.md',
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

  themeConfig: {
    ...themeConfig(),
    // 站内搜索只索引 wiki 文档（见 node/wiki）
    search: withSearchRender(themeConfig().search),
    editLink: {
      // 注意：pattern 会被序列化到客户端，必须自包含，不能引用外部函数
      pattern: ({ filePath }) =>
        // wiki 子模块的页面回到 wiki 仓库编辑
        filePath.startsWith('repos/wiki/')
          ? `https://github.com/zotero-chinese/wiki/edit/main/${filePath.slice('repos/wiki/'.length)}`
          : `https://github.com/zotero-chinese/website/edit/main/src/${filePath}`,
      text: '在 GitHub 上修改此页',
    },
  },

  head,

  markdown,

  // SEO：为每页生成唯一的 title / description / canonical / JSON-LD
  transformPageData,
  transformHead,

  ignoreDeadLinks: [
    // ignore all localhost links
    /^https?:\/\/localhost/,
  ],

  buildEnd,

  vite,

  sitemap: {
    hostname: 'https://zotero-chinese.com',
    transformItems,
  },
})
