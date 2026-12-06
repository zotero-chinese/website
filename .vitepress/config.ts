import { defineConfig } from 'vitepress'
import { head } from './config/head.ts'
import { locales } from './config/locales.ts'
import { markdown } from './config/markdown.ts'
import { themeConfig } from './config/theme-config.ts'
import { feed } from './node/feed.ts'
import { transformGitPageData } from './node/git/index.ts'
import { applyPageLastUpdated } from './node/page-lastmod.ts'
import { attachPageHead, attachSEOPageMeta } from './node/seo.ts'
import { recordPage } from './node/site-index.ts'
import { transformItems } from './node/sitemap.ts'
import vite from './node/vite.ts'

/**
 * 站点的组合根：站点级声明式配置（`config/`）、构建期机制（`node/`）与
 * 各板块的页面范围、原文目录映射在此拼装。
 * 一个钩子常由多处各贡献一段（如 SEO + Git），彼此不互相调用。
 */
export default defineConfig({
  srcDir: 'src',

  srcExclude: [
    '**/README.md',
    '**/readme.md',
    '**/AGENTS.md',
    '**/_template.md',

    // wiki 板块（百科全书），内容来自 `src/repos/wiki` 子模块
    'repos/wiki/index.md',
    // 贡献者页改由本站 `src/contributors.md` 提供（内容取自 community 子模块的汇总图），
    // 两者经 rewrites 后同为 `/contributors`，保留会重复
    'repos/wiki/contributors.md',
    // 与 `repos/wiki/user-guide/index.md` 经 rewrites 后同为 `/user-guide/`，会产生重复页面
    'en/wiki/**',
    // 子模块的仓库说明与协作文档，站内无入口
    'repos/wiki/AGENTS.md',
    'repos/wiki/README.md',
    'repos/wiki/assets/icons/README.md',

    // CSL 样式板块：样式仓库自身的工程文件与测试夹具不是站点内容
    'repos/styles/*.md',
    'repos/styles/.github/**',
    'repos/styles/.gitee/**',
    'repos/styles/lib/**',
    'repos/styles/.vitepress/**',
    'repos/styles/src/index.md',
    // 测试夹具，站内无入口也不是站点页面
    'repos/styles/src/**/items.md',
    'repos/styles/src/**/spec.md',
    'repos/styles/src/**/expected.md',

    // 博客板块
    'repos/blog/README.md',

    // community 子模块（社区资料）只有生成物与脚本，不含站点页面；
    // 其产物由 CommunityAssets 插件复制到 `public/community`，
    // 而其中的 `scripts/*/config.ts` 会被 VitePress 误当成 `additionalConfig` 加载
    'repos/community/**',
  ],

  rewrites: {
    // wiki 原文目录 → 站点路径
    'repos/wiki/:id+': ':id+',
    'en/wiki/:id+': ':id+',
    // CSL 样式
    'repos/styles/src/:id+': 'styles/:id+',
    // 博客原文
    'repos/blog/posts/:id+': 'blog/posts/:id+',
  },

  cleanUrls: true,

  locales,

  themeConfig,
  // 我们使用自定义的组件来附加变更时间
  lastUpdated: false,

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

  async buildEnd(config) {
    await feed(config)
  },
  vite,

  sitemap: {
    hostname: 'https://zotero-chinese.com',
    transformItems,
  },
})
