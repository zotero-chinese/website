import type { DefaultTheme } from 'vitepress'
import { omit } from 'es-toolkit'
import { sidebar as wikiSideBar } from '../../src/repos/wiki/.vitepress/sidebar.ts'

export const sidebar: DefaultTheme.Sidebar = {
  ...omit(wikiSideBar, ['/contributing/']),
  '/repos/styles/': [],
  '/blog/': [],
  '/': [
    { text: '关于我们', link: '/about' },
    { text: '贡献者名单', link: '/contributors' },
    { text: '社区公约', link: '/code_of_conduct' },
    {
      text: '贡献者指南',
      collapsed: false,
      items: [...wikiSideBar['/contributing/']],
    },
  ],
}
