import type { UserConfig } from 'vitepress'

export const head: NonNullable<UserConfig['head']> = [
  ['link', { rel: 'icon', type: 'image/png', href: '/logo.png' }],
  ['link', { rel: 'apple-touch-icon', href: '/logo.png' }],
  [
    'link',
    {
      rel: 'alternate',
      type: 'application/rss+xml',
      title: 'Zotero 中文社区 RSS',
      href: '/feed.xml',
    },
  ],
  ['meta', { name: 'theme-color', content: '#646cff' }],
  // 谷歌分析
  [
    'script',
    {
      async: '',
      src: 'https://www.googletagmanager.com/gtag/js?id=G-YHYFX0LRZK',
    },
  ],
  [
    'script',
    {},
    `window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-YHYFX0LRZK');`,
  ],
]
