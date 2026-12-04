import type { Plugin } from 'vite'

/**
 * wiki `user-guide/plugins/` 文档的 markdown 预处理：注入头部信息栏与末尾反馈入口，
 * 组件按 frontmatter 的 `plugin` 字段自行显隐。
 */
export function PluginDocMarkdownTransform(): Plugin {
  return {
    name: 'zotero-chinese:plugin-doc-md-transform',
    enforce: 'pre',
    transform(code, id) {
      if (!/user-guide\/plugins\/.*\.md/.test(id)) return null
      return injectPluginDocComponents(code)
    },
  }
}

function injectPluginDocComponents(code: string): string {
  if (code.includes('<PluginDocHeader')) return code

  // 前置 script setup（参照 CSL 详情页的注入方式，保证组件可用）
  const scriptSetup = [
    '<script setup>',
    'import PluginDocHeader from "@theme/components/wiki/PluginDocHeader.vue"',
    'import PluginFeedback from "@theme/components/wiki/PluginFeedback.vue"',
    '</script>',
  ].join('\n')

  // 在一级标题后注入头部信息栏
  const lines = code.split('\n')
  const headingIndex = lines.findIndex((line) => /^#\s+/.test(line))
  if (headingIndex !== -1) {
    lines.splice(headingIndex + 1, 0, '', '<PluginDocHeader />')
  }
  // 文档末尾（评论区上方）注入反馈入口
  let injected = `${lines.join('\n')}\n\n<PluginFeedback />\n`

  // script setup 须位于 frontmatter 之后、正文之前
  const fmMatch = injected.match(/^---\n[\s\S]*?\n---\n?/)
  if (fmMatch) {
    injected = injected.replace(fmMatch[0], `${fmMatch[0]}${scriptSetup}\n\n`)
  } else {
    injected = `${scriptSetup}\n\n${injected}`
  }
  return injected
}
