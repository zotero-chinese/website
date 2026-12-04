/**
 * 获取 markdown 内容中的标题
 */
export function getDefaultTitle(content: string) {
  const match = content.match(/^(#+)\s+(.+)/m)
  return match?.[2] || ''
}

/**
 * 从 Markdown 源码提取干净的纯文本摘要（供 RSS 订阅与 SEO meta description 共用）
 */
export function getTextSummary(text: string, count = 100) {
  if (!text) return ''
  const cleaned = text
    // 去除 frontmatter
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
    // 去除 script / style 块与 HTML 注释
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    // 去除代码块
    .replace(/```[\s\S]*?```/g, '')
    // 去除 VitePress 容器标记行与 TOC
    .replace(/^\s*:{3,}.*$/gm, '')
    .replace(/\[\[TOC\]\]/gi, '')
    // 去除标题行
    .replace(/^#{1,6}\s+.*$/gm, '')
    // 去除图片语法
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    // 链接仅保留锚文本
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    // 去除引用与列表前缀
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    // 去除内联 HTML 标签与 Markdown 装饰符
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_`~]/g, '')
    // 合并空白
    .replace(/\s+/g, ' ')
    .trim()

  if (cleaned.length <= count) return cleaned
  return `${cleaned.slice(0, count - 1).trimEnd()}…`
}
