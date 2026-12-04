import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

/**
 * CSL 样式详情页的 markdown 预处理。
 *
 * `styles` 子模块为每个样式生成的 md 里只有占位注释，标题、元数据、下载链接
 * 与示例区都需要在构建期补齐，才能被 SSR 渲染（利于 SEO）。
 */
export function MarkdownTransform(): Plugin {
  return {
    name: 'zotero-chinese:style-md-transform',
    enforce: 'pre',
    transform(code, id) {
      // id 为文件磁盘绝对路径
      if (!/repos\/styles\/src\/.*\.md/.test(id)) return null

      // 读取同目录 metadata.json，注入 frontmatter，
      // 使详情页标题、元数据、下载链接等可在 SSR 阶段渲染（利于 SEO），
      // 客户端也无需再 fetch
      const metaPath = path.join(path.dirname(id), 'metadata.json')
      const styleData = existsSync(metaPath) ? readFileSync(metaPath, 'utf8').trim() : 'null'

      // 为详情页增加 md 前言
      code = [
        '---',
        'sidebar: false',
        'comments: false',
        'editLink: false',
        `styleData: ${styleData}`,
        '---',
        code,
      ].join('\n')

      // CSL 详情页的头部块
      code = code.replace(
        '<!-- PLACEHOLDER FOR WEBSITE - BEFORE FILE -->',
        [
          '<script setup>',
          'import StyleDetails from "@theme/components/market-styles/style-details.vue"',
          '</script>',
          '<StyleDetails />',
        ].join('\n'),
      )

      // CSL 详情页的折叠块
      code = code
        .replaceAll('<!-- PLACEHOLDER FOR WEBSITE - BEFORE RESULT -->', '::: details\n\n')
        .replaceAll('<!-- PLACEHOLDER FOR WEBSITE - AFTER RESULT -->', ':::\n\n')

      // escape: （张三，2008）<sup>[1](42)</sup>
      code = code.replaceAll(/\[(\d+)\]\(([\d-]*)\)/g, '\\[$1\\]\\($2\\)')

      return code
    },
  }
}
