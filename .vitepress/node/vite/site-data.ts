import type { Plugin } from 'vite'
import { ensureSiteData, writeSiteData } from '../site-data.ts'

const VIRTUAL_ID = 'virtual:site-data'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

/**
 * 站点的稳定数据通过 `virtual:site-data` 进入 SSR，由各组件把当前页所需数据
 * 内联到 HTML；客户端虚拟模块不包含数据，改为按需 fetch `public/site-data/*.json`。
 */
export function SiteData(): Plugin {
  let isSsr = false

  return {
    name: 'zotero-chinese:site-data',
    configResolved(config) {
      isSsr = Boolean(config.build.ssr)
    },
    async buildStart() {
      const data = await ensureSiteData()
      if (!isSsr) writeSiteData(data)
    },
    configureServer() {
      if (!isSsr) void ensureSiteData().then(writeSiteData)
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      const data = await ensureSiteData()
      if (isSsr || this.environment?.name === 'ssr') {
        return `export const serverData = ${JSON.stringify(data)}`
      }
      return 'export const serverData = undefined'
    },
  }
}
