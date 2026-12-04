import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

/** CSL 详情页的 markdown 预处理：子模块生成的 md 只有占位注释，需补齐才能 SSR */
export function StyleMarkdownTransform(): Plugin {
  return {
    name: 'zotero-chinese:style-md-transform',
    enforce: 'pre',
    transform(code, id) {
      if (!/repos\/styles\/src\/.*\.md/.test(id)) return null

      // 注入同目录 metadata.json 到 frontmatter，客户端无需再 fetch。
      // 剔除已在正文呈现的超大 citations/bibliography 字段，避免每页多背数 KB
      const metaPath = path.join(path.dirname(id), 'metadata.json')
      let styleData = 'null'
      if (existsSync(metaPath)) {
        try {
          const rawMeta = JSON.parse(readFileSync(metaPath, 'utf8')) as Record<string, unknown>
          const { citations: _c, bibliography: _b, ...slimMeta } = rawMeta
          styleData = JSON.stringify(slimMeta)
        } catch {
          styleData = readFileSync(metaPath, 'utf8').trim()
        }
      }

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
          'import StyleDetails from "@theme/components/market-styles/StyleDetails.vue"',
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
