import { describe, expect, it } from 'vite-plus/test'
import { getBilingualHreflang, resolveRoutePath } from '../.vitepress/node/seo.ts'
import { getTextSummary } from '../.vitepress/node/markdown/text.ts'
import {
  formatStyleClass,
  formatStyleFormat,
} from '../.vitepress/theme/components/market-styles/style-format.ts'

describe('seo & style shared helpers', () => {
  it('getBilingualHreflang emits alternates only for routes that exist in both zh and en', () => {
    expect(resolveRoutePath('plugins/l0o0/jasminum.md')).toBe('/plugins/l0o0/jasminum')
    expect(resolveRoutePath('plugins/index.md')).toBe('/plugins/')

    expect(getBilingualHreflang('/')).toHaveLength(3)
    expect(getBilingualHreflang('/plugins/')).toHaveLength(3)
    expect(getBilingualHreflang('/en/styles/')).toHaveLength(3)

    // 中文独占页面不应输出指向 404 的 /en/... hreflang
    expect(getBilingualHreflang('/user-guide/install')).toEqual([])
    expect(getBilingualHreflang('/styles/清华大学/')).toEqual([])
    expect(getBilingualHreflang('/translators/abc')).toEqual([])
    expect(getBilingualHreflang('/blog/posts/zotero-8')).toEqual([])
  })

  it('formats style class and citation format labels', () => {
    expect(formatStyleClass('in-text')).toBe('文内引注')
    expect(formatStyleClass('note')).toBe('脚注')
    expect(formatStyleFormat('author-date')).toBe('著者—出版年')
  })

  it('getTextSummary strips frontmatter, containers, markdown syntax and truncates cleanly', () => {
    const md = `---
title: 示例
---

# 标题

::: tip
提示内容
:::

这是 **[Zotero 中文社区](https://zotero-chinese.com)** 的说明文档 ![logo](/logo.png)。`
    expect(getTextSummary(md, 100)).toBe('提示内容 这是 Zotero 中文社区 的说明文档 。')
  })
})
