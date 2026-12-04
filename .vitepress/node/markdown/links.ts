import type { Plugin } from 'vite'

/**
 * 把指向本站线上地址的 Markdown 链接改写成站内相对链接。
 *
 * wiki 子模块的文档里常写死 `https://zotero-chinese.com/user-guide/...`，
 * 直接保留会让读者跳出站点，也会让本地搜索索引到外部地址。
 */
export function MarkdownLinks(): Plugin {
  return {
    name: 'zotero-chinese:markdown-links',
    enforce: 'pre',
    transform(code, id) {
      // id 为文件磁盘绝对路径
      if (!/\.md\b/.test(id)) return null

      // convert links to relative
      code = code.replaceAll(/\]\(https?:\/\/zotero-chinese\.com\/user-guide\//g, '](/user-guide/')
      code = code.replaceAll(/\]\(https?:\/\/zotero-chinese\.com\/plugins\/?/g, '](/plugins/')
      code = code.replaceAll(/\]\(https?:\/\/zotero-chinese\.com\/styles\/?/g, '](/styles/')
      code = code.replaceAll(/\]\(https?:\/\/zotero-chinese\.com\//g, '](/')

      return code
    },
  }
}
