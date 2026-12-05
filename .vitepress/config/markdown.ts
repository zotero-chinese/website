import type { UserConfig } from 'vitepress'
import { markdown as _markdown } from '../../src/repos/wiki/.vitepress/markdown.ts'
import { restoreHtmlInlineLinkLevel } from '../node/markdown/html-inline-link.ts'
import { percentImageWidthToStyle } from '../node/markdown/image-percent-width.ts'

const WIKI_CONFIG = _markdown?.config

export const markdown: UserConfig['markdown'] = {
  ..._markdown,
  // wiki 用的是 VitePress 1.x 的键名 `lazyLoading`，2.x 已改名 `lazyLoad`
  image: { lazyLoad: true },
  config: async (md) => {
    await WIKI_CONFIG?.(md)
    // 须在 wiki 的配置之后，覆盖 VitePress `componentPlugin` 装上的 html_inline
    restoreHtmlInlineLinkLevel(md)
    percentImageWidthToStyle(md)
  },
}
