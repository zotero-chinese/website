import type { DefaultTheme, UserConfig } from 'vitepress'
import { editLink } from './edit-link.ts'

/**
 * wiki 板块（百科全书）在站点配置中的片段。
 *
 * wiki 内容来自 `src/repos/wiki` 子模块，经 rewrites 提升到站点根路径，
 * 因此这里集中它带来的三处站点级影响：路由重写、编辑链接与站内搜索过滤。
 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = [
  'repos/wiki/index.md',
  // 与 `repos/wiki/user-guide/index.md` 经 rewrites 后同为 `/user-guide/`，会产生重复页面
  'en/wiki/**',
]

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {
  'repos/wiki/:id+': ':id+',
  'en/wiki/:id+': ':id+',
}

/**
 * wiki 文档页的专属描述。
 */
export const landingDescriptions: Record<string, string> = {
  'user-guide/index.md':
    'Zotero 百科全书：涵盖安装、添加与编辑条目、管理文库、创建参考文献、同步与备份、插件配置等 Zotero 中文使用教程，并汇总了最常见的问题与解决办法。',
}

/** wiki 页面在 GitHub 上的编辑链接跳到 wiki 仓库 */
export { editLink }

/**
 * 站内搜索只索引 wiki 文档。
 *
 * 插件、样式、转换器等市场页是数据驱动的列表页，索引它们只会让搜索结果
 * 里塞满重复的条目名；这些页面本身已有筛选与搜索。
 */
export function withSearchRender(
  search: NonNullable<UserConfig['themeConfig']>['search'],
): NonNullable<DefaultTheme.Config['search']> {
  const base = search as NonNullable<DefaultTheme.Config['search']> | undefined
  return {
    ...base,
    options: {
      ...base?.options,
      _render(src, env, md) {
        const html = md.render(src, env)
        if (env.frontmatter?.search === false) return ''
        if (!env.relativePath.startsWith('repos/wiki')) return ''
        return html
      },
    },
  } as NonNullable<DefaultTheme.Config['search']>
}
