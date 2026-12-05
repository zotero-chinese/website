import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

/** 详情页只读元信息，这三项占 metadata 体积的 78%，且改由 `public/styles-data` 按需 fetch */
const STYLE_DATA_OMITTED = ['citations', 'bibliography', 'test_result'] as const

/** CSL 详情页的 markdown 预处理：子模块生成的 md 只有占位注释，需补齐才能 SSR */
export function StyleMarkdownTransform(): Plugin {
  return {
    name: 'zotero-chinese:style-md-transform',
    enforce: 'pre',
    transform(code, id) {
      if (!/repos\/styles\/src\/.*\.md/.test(id)) return null

      // 注入同目录 metadata.json 到 frontmatter，客户端无需再 fetch
      const metaPath = path.join(path.dirname(id), 'metadata.json')
      let styleData = 'null'
      if (existsSync(metaPath)) {
        const meta = JSON.parse(readFileSync(metaPath, 'utf8'))
        for (const field of STYLE_DATA_OMITTED) delete meta[field]
        styleData = JSON.stringify(meta)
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
