import { describe, expect, it } from 'vite-plus/test'
import { getBilingualHreflang, resolveRoutePath } from '../.vitepress/node/seo.ts'
import { getTextSummary } from '../.vitepress/node/markdown/text.ts'
import {
  buildCommunityDownloadUrl,
  buildPluginDownloadUrls,
  getPluginDisplayName,
  getSupportedZoteroVersions,
} from '../.vitepress/node/market-plugins/data/plugin-utils.ts'
import {
  formatStyleClass,
  formatStyleFormat,
} from '../.vitepress/node/market-styles/data/style-format.ts'

describe('plugin & style shared helpers', () => {
  it('buildCommunityDownloadUrl handles v-prefixed, bare, uppercase-V, and Gitee releases', () => {
    expect(
      buildCommunityDownloadUrl('l0o0/jasminum', {
        tagName: 'v1.1.43',
        xpiVersion: '1.1.43',
        xpiFileName: 'jasminum_1.1.43.xpi',
      }),
    ).toBe('https://ftp.zotero-chinese.com/addons/l0o0/jasminum/v1.1.43/jasminum_1.1.43.xpi')

    // 无 v 前缀的 tag 自动补小写 v
    expect(
      buildCommunityDownloadUrl('windingwind/zotero-better-notes', {
        tagName: '1.0.4',
        xpiVersion: '1.0.4',
        xpiFileName: 'zotero-better-notes.xpi',
      }),
    ).toBe(
      'https://ftp.zotero-chinese.com/addons/windingwind/zotero-better-notes/v1.0.4/zotero-better-notes.xpi',
    )

    // 保留大写 V tag
    expect(
      buildCommunityDownloadUrl('syt2/paper-chat-for-zotero', {
        tagName: 'V3.9.6',
        xpiVersion: '3.9.6',
        xpiFileName: 'ai-paper-chat.xpi',
      }),
    ).toBe(
      'https://ftp.zotero-chinese.com/addons/syt2/paper-chat-for-zotero/V3.9.6/ai-paper-chat.xpi',
    )

    // Gitee 源优先按 xpiVersion 映射
    expect(
      buildCommunityDownloadUrl('MuiseDestiny/zotero-gpt', {
        tagName: '3.1.4',
        xpiVersion: '3.1.196',
        xpiDownloadUrl: {
          github: 'https://gitee.com/MuiseDestiny/plugins/raw/master/zotero-gpt.xpi',
        },
      }),
    ).toBe('https://ftp.zotero-chinese.com/addons/MuiseDestiny/zotero-gpt/v3.1.196/zotero-gpt.xpi')

    expect(
      buildCommunityDownloadUrl('l0o0/jasminum', { tagName: 'v1.0.0', xpiVersion: '1.0.0' }),
    ).toBeUndefined()
  })

  it('buildPluginDownloadUrls places community mirror first alongside original sources', () => {
    const urls = buildPluginDownloadUrls('l0o0/jasminum', {
      tagName: 'v1.1.43',
      xpiVersion: '1.1.43',
      xpiFileName: 'jasminum_1.1.43.xpi',
      xpiDownloadUrl: {
        github: 'https://github.com/l0o0/jasminum/releases/download/v1.1.43/jasminum_1.1.43.xpi',
        ghProxy:
          'https://gh-proxy.org/https://github.com/l0o0/jasminum/releases/download/v1.1.43/jasminum_1.1.43.xpi',
      },
    })
    expect(Object.keys(urls)).toEqual(['community', 'github', 'ghProxy'])
  })

  it('plugin & style shared helpers format versions, display names, and style labels', () => {
    expect(
      getSupportedZoteroVersions([
        { targetZoteroVersion: '8,7' },
        { targetZoteroVersion: '6,8,11' },
      ]),
    ).toEqual(['6', '7', '8', '11 Beta'])
    expect(
      getPluginDisplayName({ name: 'Jasminum', nameZh: '茉莉花', description: '' }, 'zh-CN'),
    ).toBe('茉莉花')
    expect(
      getPluginDisplayName({ name: 'Jasminum', nameZh: '茉莉花', description: '' }, 'en-US'),
    ).toBe('Jasminum')
    expect(formatStyleClass('in-text')).toBe('文内引注')
    expect(formatStyleClass('note')).toBe('脚注')
    expect(formatStyleFormat('author-date')).toBe('著者—出版年')
  })

  it('getBilingualHreflang emits alternates only for routes that exist in both zh and en', () => {
    expect(resolveRoutePath('plugins/l0o0/jasminum.md')).toBe('/plugins/l0o0/jasminum')
    expect(resolveRoutePath('plugins/index.md')).toBe('/plugins/')

    expect(getBilingualHreflang('/')).toHaveLength(3)
    expect(getBilingualHreflang('/plugins/')).toHaveLength(3)
    expect(getBilingualHreflang('/en/plugins/l0o0/jasminum')).toHaveLength(3)

    // 中文独占页面不应输出指向 404 的 /en/... hreflang
    expect(getBilingualHreflang('/user-guide/install')).toEqual([])
    expect(getBilingualHreflang('/styles/清华大学/')).toEqual([])
    expect(getBilingualHreflang('/translators/abc')).toEqual([])
    expect(getBilingualHreflang('/blog/posts/zotero-8')).toEqual([])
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
