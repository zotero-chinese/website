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
import { MarkdownLinks } from './markdown/links.ts'
import { CslAssets } from './market-styles/vite/csl-assets.ts'
import { DataAssets as StyleDataAssets } from './market-styles/vite/data-assets.ts'
import { MarkdownTransform as StyleMarkdownTransform } from './market-styles/vite/md-transform.ts'
import { DataAssets as PluginDataAssets } from './market-plugins/vite/data-assets.ts'
import { MarkdownTransform as PluginMarkdownTransform } from './market-plugins/vite/md-transform.ts'

export default defineConfig({
  define: {
    // 启用生产环境构建下激活不匹配的详细警告
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true',
  },
  resolve: {
    alias: [
      {
        // @theme -> themeDir is a build-in alias of VitePress
        find: '@wiki',
        replacement: resolve('src/repos/wiki/'),
      },
      {
        find: '@node',
        replacement: resolve('.vitepress/node/'),
      },
      // 覆盖 VitePress 内置的社交链接组件
      {
        find: /^\.\/VPSocialLinks\.vue$/,
        replacement: fileURLToPath(
          new URL('../theme/components/layout/nav-social-links.vue', import.meta.url),
        ),
      },
    ],
  },
  plugins: [
    Inspect(),
    VueDevTools(),
    AutoImport({
      // vite root 是 srcDir，显式指定到仓库根，生成物保持提交
      dts: resolve('auto-imports.d.ts'),
      resolvers: [ElementPlusResolver()],
    }),

    /**
     * unplugin-vue-components
     *
     * @see https://github.com/unplugin/unplugin-vue-components?tab=readme-ov-file#usage
     */
    Components({
      // vite root 是 srcDir，显式指定到仓库根，生成物保持提交
      dts: resolve('components.d.ts'),
      dirs: ['.vitepress/theme/components'],
      // allow auto load markdown components under `./src/components/`
      extensions: ['vue', 'md'],
      // allow auto import and register components used in markdown
      include: [/\.vue$/, /\.vue\?vue/, /\.md$/],
      resolvers: [ElementPlusResolver(), IconsResolver({ prefix: 'i' })],
    }),

    /**
     * unplugin-icons
     *
     * @see https://github.com/unplugin/unplugin-icons?tab=readme-ov-file#configuration
     */
    Icons(),

    // markdown 文本处理：站点链接归一 + 各板块的页面注入
    MarkdownLinks(),
    StyleMarkdownTransform(),
    PluginMarkdownTransform(),

    // 生成 public/styles-data/ 与 public/plugin-data/ 下的静态数据 JSON
    StyleDataAssets(),
    PluginDataAssets(),

    llmstxt({
      ignoreFiles: ['translators/**', 'styles/**', 'plugins/**'],
    }),

    // 开发环境下提供 CSL 样式文件的访问
    CslAssets(),
  ],
  ssr: {
    noExternal: ['element-plus', 'highcharts', 'highcharts-vue', '@highcharts/dashboards'],
  },
  optimizeDeps: {
    include: ['element-plus/es', '@giscus/vue'],
  },
})
