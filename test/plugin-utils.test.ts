import { describe, expect, it } from 'vite-plus/test'
import { getBilingualHreflang, resolveRoutePath } from '../.vitepress/node/seo.ts'
import { pluginZoteroVersions } from '../.vitepress/shared/plugin-zotero-versions.ts'
import { enLocale } from '../.vitepress/theme/locales/plugin-market.ts'
import {
  buildCommunityDownloadUrl,
  buildPluginDownloadUrls,
  formatTargetZoteroVersions,
  getPluginDisplayName,
} from '../.vitepress/theme/components/market-plugins/plugin-utils.ts'

describe('plugin helpers', () => {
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
      buildCommunityDownloadUrl('shanbay/shanbay-translate', {
        tagName: 'custom',
        xpiVersion: '0.1.14',
        xpiDownloadUrl: { github: 'https://media-zip1.baydn.com/files/translate.zip' },
      }),
    ).toBe('https://ftp.zotero-chinese.com/addons/shanbay/shanbay-translate/v0.1.14/translate.zip')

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

  it('omits generated GitHub proxies for third-party downloads', () => {
    const github = 'https://media-zip1.baydn.com/files/translate.zip'
    const urls = buildPluginDownloadUrls('shanbay/shanbay-translate', {
      tagName: 'custom',
      xpiVersion: '0.1.14',
      xpiDownloadUrl: { github, ghProxy: `https://gh-proxy.org/${github}` },
    })
    expect(urls).toEqual({
      community:
        'https://ftp.zotero-chinese.com/addons/shanbay/shanbay-translate/v0.1.14/translate.zip',
      github,
    })
  })

  it('formats supported Zotero versions and display names', () => {
    expect(
      pluginZoteroVersions([{ targetZoteroVersion: '8,7' }, { targetZoteroVersion: '6,8,11' }]),
    ).toEqual(['6', '7', '8', '11'])
    expect(formatTargetZoteroVersions({ targetZoteroVersion: '10,11' }, enLocale)).toBe(
      'Download plugin for Zotero 10, 11',
    )
    expect(
      getPluginDisplayName({ name: 'Jasminum', nameZh: '茉莉花', description: '' }, 'zh-CN'),
    ).toBe('茉莉花')
    expect(
      getPluginDisplayName({ name: 'Jasminum', nameZh: '茉莉花', description: '' }, 'en-US'),
    ).toBe('Jasminum')
  })

  it('getBilingualHreflang covers plugin detail pages on top of the bilingual landing pages', () => {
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
})
