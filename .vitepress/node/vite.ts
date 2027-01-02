import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import AutoImport from 'unplugin-auto-import/vite'
import IconsResolver from 'unplugin-icons/resolver'
import Icons from 'unplugin-icons/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import Components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'
import Inspect from 'vite-plugin-inspect'
import VueDevTools from 'vite-plugin-vue-devtools'
import llmstxt from 'vitepress-plugin-llms'
import { AbsoluteSiteLinks } from './markdown/absolute-site-links.ts'
import { CommunityAssets } from './vite/community-assets.ts'
import { PluginDataAssets } from './vite/plugin-data-assets.ts'
import { PluginDocMarkdownTransform } from './vite/plugin-doc-md-transform.ts'
import { SearchIndexData } from './vite/search-index-data.ts'
import { SiteData } from './vite/site-data.ts'
import { CslAssets } from './vite/style-csl-assets.ts'
import { StyleDataAssets } from './vite/style-data-assets.ts'
import { StyleMarkdownTransform } from './vite/style-md-transform.ts'

export default defineConfig({
  define: {
    // 生产构建下输出激活不匹配的详细警告
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true',
  },
  resolve: {
    // 路径别名统一由 tsconfig.json 的 paths 解析
    tsconfigPaths: true,
    alias: [
      // 覆盖 VitePress 内置的社交链接组件
      {
        find: /^\.\/VPSocialLinks\.vue$/,
        replacement: fileURLToPath(
          new URL('../theme/components/layout/NavSocialLinks.vue', import.meta.url),
        ),
      },
    ],
  },
  plugins: [
    Inspect(),
    VueDevTools(),
    AutoImport({
      // 显式指定到仓库根（vite root 是 srcDir），生成物保持提交
      dts: resolve('auto-imports.d.ts'),
      resolvers: [ElementPlusResolver()],
    }),

    // unplugin-vue-components
    Components({
      // vite root 是 srcDir，故路径按仓库根解析；组件名取文件名（PascalCase）
      dts: resolve('components.d.ts'),
      dirs: [resolve('.vitepress/theme/components')],
      extensions: ['vue', 'md'],
      include: [/\.vue$/, /\.vue\?vue/],
      resolvers: [ElementPlusResolver(), IconsResolver({ prefix: 'i' })],
    }),

    // unplugin-icons
    Icons(),

    // markdown 预处理：站内链接归一 + 各板块页面注入
    AbsoluteSiteLinks(),
    StyleMarkdownTransform(),
    PluginDocMarkdownTransform(),

    // 生成 public/{styles,plugin}-data/ 下按需 fetch 的 JSON
    StyleDataAssets(),
    PluginDataAssets(),

    // 生成 public/site-data/ 下的稳定 JSON，并通过 virtual:site-data 提供 SSR 数据
    SiteData(),

    // 本地搜索索引改为运行时读取稳定 JSON，避免内容更新改变 JS chunk hash
    SearchIndexData(),

    // 生成 llms.txt / llms-full.txt，跳过纯数据页
    llmstxt({
      ignoreFiles: [
        'translators/**',
        'styles/**',
        'plugins/**',
        'en/plugins/**',
        'en/styles/**',
        'en/translators/**',
        'en/wiki/**',
        '**/AGENTS.md',
        '**/README.md',
        '**/readme.md',
        'repos/blog/index.md',
        'public/**',
        // 上面是改写后的输出路径，插件收集阶段按源路径过滤
        'repos/styles/src/**',
      ],
    }),

    CslAssets(),
    CommunityAssets(),
  ],
  ssr: {
    noExternal: ['element-plus', 'highcharts', 'highcharts-vue', '@highcharts/dashboards'],
  },
  optimizeDeps: {
    include: ['element-plus/es', '@giscus/vue'],
  },
})
