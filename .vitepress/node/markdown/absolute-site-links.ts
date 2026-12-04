import type { Plugin } from 'vite'

/**
 * 把写死的本站线上地址改写成站内相对链接。
 *
 * wiki 文档常写 `https://zotero-chinese.com/user-guide/...`，
 * 保留会让读者跳出站点，也会让本地搜索索引到外部地址。
 */
export function AbsoluteSiteLinks(): Plugin {
  return {
    name: 'zotero-chinese:absolute-site-links',
    enforce: 'pre',
    transform(code, id) {
      if (!/\.md\b/.test(id)) return null

      code = code.replaceAll(/\]\(https?:\/\/zotero-chinese\.com\/user-guide\//g, '](/user-guide/')
      code = code.replaceAll(/\]\(https?:\/\/zotero-chinese\.com\/plugins\/?/g, '](/plugins/')
      code = code.replaceAll(/\]\(https?:\/\/zotero-chinese\.com\/styles\/?/g, '](/styles/')
      code = code.replaceAll(/\]\(https?:\/\/zotero-chinese\.com\//g, '](/')

      return code
    },
  }
}
