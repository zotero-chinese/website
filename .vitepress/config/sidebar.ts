import type { DefaultTheme } from 'vitepress'
import { omit } from 'es-toolkit'
import { sidebar as wikiSidebar } from '../../src/repos/wiki/.vitepress/sidebar.ts'

/**
 * 站点侧边栏。
 *
 * 以 wiki 子模块维护的侧边栏为基础（百科全书各章节），
 * 去掉其中 `/contributing/` 分组（本站把它挂到根路径下），
 * 再补上本站自己的低频页面与市场页的空侧边栏。
 */
export const sidebar: DefaultTheme.Sidebar = {
  ...omit(wikiSidebar, ['/contributing/']),
  '/styles/': [],
  '/blog/': [],
  '/': [
    { text: '关于我们', link: '/about' },
    { text: '贡献者名单', link: '/contributors' },
    { text: '社区公约', link: '/code_of_conduct' },
    {
      text: '贡献者指南',
      collapsed: false,
      items: [...wikiSidebar['/contributing/']],
    },
  ],
}
