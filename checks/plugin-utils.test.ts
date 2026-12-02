import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  getBilingualHreflang,
  resolveRoutePath,
} from '../src/.vitepress/config/transform.config.ts'
import { getTextSummary } from '../src/.vitepress/utils/markdown.ts'
import {
  buildCommunityDownloadUrl,
  buildPluginDownloadUrls,
  getPluginDisplayName,
  getSupportedZoteroVersions,
} from '../src/.vitepress/utils/plugin.ts'
import { formatStyleClass, formatStyleFormat } from '../src/.vitepress/utils/styleFormat.ts'

test('buildCommunityDownloadUrl handles v-prefixed, bare, uppercase-V, and Gitee releases', () => {
  assert.equal(
    buildCommunityDownloadUrl('l0o0/jasminum', {
      tagName: 'v1.1.43',
      xpiVersion: '1.1.43',
      xpiFileName: 'jasminum_1.1.43.xpi',
    }),
    'https://ftp.zotero-chinese.com/addons/l0o0/jasminum/v1.1.43/jasminum_1.1.43.xpi',
  )

  // 无 v 前缀的 tag 自动补小写 v
  assert.equal(
    buildCommunityDownloadUrl('windingwind/zotero-better-notes', {
      tagName: '1.0.4',
      xpiVersion: '1.0.4',
      xpiFileName: 'zotero-better-notes.xpi',
    }),
    'https://ftp.zotero-chinese.com/addons/windingwind/zotero-better-notes/v1.0.4/zotero-better-notes.xpi',
  )

  // 保留大写 V tag
  assert.equal(
    buildCommunityDownloadUrl('syt2/paper-chat-for-zotero', {
      tagName: 'V3.9.6',
      xpiVersion: '3.9.6',
      xpiFileName: 'ai-paper-chat.xpi',
    }),
    'https://ftp.zotero-chinese.com/addons/syt2/paper-chat-for-zotero/V3.9.6/ai-paper-chat.xpi',
  )

  // Gitee 源优先按 xpiVersion 映射
  assert.equal(
    buildCommunityDownloadUrl('MuiseDestiny/zotero-gpt', {
      tagName: '3.1.4',
      xpiVersion: '3.1.196',
      xpiDownloadUrl: {
        github: 'https://gitee.com/MuiseDestiny/plugins/raw/master/zotero-gpt.xpi',
      },
    }),
    'https://ftp.zotero-chinese.com/addons/MuiseDestiny/zotero-gpt/v3.1.196/zotero-gpt.xpi',
  )

  assert.equal(
    buildCommunityDownloadUrl('l0o0/jasminum', { tagName: 'v1.0.0', xpiVersion: '1.0.0' }),
    undefined,
  )
})

test('buildPluginDownloadUrls places community mirror first alongside original sources', () => {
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
  assert.deepEqual(Object.keys(urls), ['community', 'github', 'ghProxy'])
})

test('plugin & style shared helpers format versions, display names, and style labels', () => {
  assert.deepEqual(
    getSupportedZoteroVersions([{ targetZoteroVersion: '8,7' }, { targetZoteroVersion: '6,8,11' }]),
    ['6', '7', '8', '11 Beta'],
  )
  assert.equal(
    getPluginDisplayName({ name: 'Jasminum', nameZh: '茉莉花', description: '' }, 'zh-CN'),
    '茉莉花',
  )
  assert.equal(
    getPluginDisplayName({ name: 'Jasminum', nameZh: '茉莉花', description: '' }, 'en-US'),
    'Jasminum',
  )
  assert.equal(formatStyleClass('in-text'), '文内引注')
  assert.equal(formatStyleClass('note'), '脚注')
  assert.equal(formatStyleFormat('author-date'), '著者—出版年')
})

test('getBilingualHreflang emits alternates only for routes that exist in both zh and en', () => {
  assert.equal(resolveRoutePath('plugins/l0o0/jasminum.md'), '/plugins/l0o0/jasminum')
  assert.equal(resolveRoutePath('plugins/index.md'), '/plugins/')

  assert.equal(getBilingualHreflang('/').length, 3)
  assert.equal(getBilingualHreflang('/plugins/').length, 3)
  assert.equal(getBilingualHreflang('/en/plugins/l0o0/jasminum').length, 3)

  // 中文独占页面不应输出指向 404 的 /en/... hreflang
  assert.deepEqual(getBilingualHreflang('/user-guide/install'), [])
  assert.deepEqual(getBilingualHreflang('/styles/清华大学/'), [])
  assert.deepEqual(getBilingualHreflang('/translators/abc'), [])
  assert.deepEqual(getBilingualHreflang('/blog/posts/zotero-8'), [])
})

test('getTextSummary strips frontmatter, containers, markdown syntax and truncates cleanly', () => {
  const md = `---
title: 示例
---

# 标题

::: tip
提示内容
:::

这是 **[Zotero 中文社区](https://zotero-chinese.com)** 的说明文档 ![logo](/logo.png)。`
  assert.equal(getTextSummary(md, 100), '提示内容 这是 Zotero 中文社区 的说明文档 。')
})
