// 有 import 才被视为 module，`declare module` 才是对既有模块的扩充而非重定义
import 'vitepress'

declare module 'vitepress' {
  interface PageData {
    /**
     * SEO 改写之前的标题，由 `node/seo.ts` 在 `transformPageData` 里写入。
     *
     * wiki 页的标题会被加上「Zotero 」前缀以提升搜索匹配度，但订阅源展示的是
     * 源文件里的原标题，因此需要在改写的同一处把原值留下来。
     */
    rawTitle: string
  }
}

declare module 'virtual:site-data' {
  import type { SiteData } from '../shared/site-data.ts'

  /** SSR 构建中为完整站点数据；客户端构建中为 undefined，由页面按需 fetch */
  export const serverData: SiteData | undefined
}
