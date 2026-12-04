import type { DefaultTheme, UserConfig } from 'vitepress'
import { head } from './head.ts'
import { nav, navEn } from './nav.ts'
import { sidebar } from './sidebar.ts'

/**
 * 站点多语言配置。
 *
 * `root` 为中文站点配置，`en` 为英文市场页配置；两者的 `<head>`、导航、
 * 页脚与 404 文案各自独立，因此都写在这里。
 */
export const locales: UserConfig['locales'] = {
  root: {
    label: '中文',
    lang: 'zh-CN',
    title: 'Zotero 中文社区',
    description: 'Zotero 中文维护小组',
    head: [
      ...head,
      [
        'meta',
        {
          name: 'keywords',
          content:
            'Zotero, Zotero中文, Zotero中文社区, Zotero教程, Zotero下载, Zotero插件, Zotero插件商店, Zotero参考文献格式, Zotero引用格式, CSL样式, GB/T 7714, 中文引用格式, Zotero Translator, 文献管理软件',
        },
      ],
      ['meta', { property: 'og:title', content: 'Zotero 中文社区' }],
      [
        'meta',
        {
          property: 'og:description',
          content: 'Zotero 中文使用手册、插件商店、CSL 样式、Translator 及开发者文档',
        },
      ],
    ],
    themeConfig: {
      nav,
      sidebar,

      footer: {
        message: `Zotero 是 Corporation for Digital Scholarship 的注册商标，本站与该机构无从属或关联关系`,
        copyright:
          '本工作以 知识共享 署名 - 相同方式共享 和 MIT 协议共享，版权所有 © 2020-至今 Zotero 中文社区及其贡献者',
      },
    },
  },
  en: {
    label: 'English',
    lang: 'en-US',
    title: 'Zotero Chinese Community',
    description: 'Zotero Chinese Community Maintenance Team, Zotero Plugin Market, CSL-M Styles.',
    head: [
      ...head,
      [
        'meta',
        {
          name: 'keywords',
          content:
            'Zotero, Zotero Chinese, Zotero Chinese Community, Zotero Plugin, Zotero Plugin Store, Zotero Plugin Market, Zotero Plugin Marketplace, Zotero Chinese CSL Style, GB/T 7714',
        },
      ],
      ['meta', { property: 'og:title', content: 'Zotero Chinese Community' }],
      [
        'meta',
        {
          property: 'og:description',
          content:
            'Zotero Chinese Community, Zotero Plugin Store, Zotero Plugin Market, Zotero Chinese CSL Style',
        },
      ],
    ],
    link: '/en/',
    themeConfig: {
      nav: navEn,
      sidebar,

      notFound: {
        title: 'Page Not Found',
        quote: 'NOTE: Some pages are only available in Chinese!',
        link: '/en/',
        linkText: 'Take me home',
      },

      footer: {
        message: `Zotero is a registered trademark of the Corporation for Digital Scholarship. This site is not affiliated with or endorsed by Corporation for Digital Scholarship.`,
        copyright:
          'This work is shared under the CC BY-SA and MIT licenses. Copyright © 2020-present Zotero Chinese Community and its contributors.',
      },
    },
  },
}
