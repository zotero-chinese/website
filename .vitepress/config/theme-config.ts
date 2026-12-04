import type { DefaultTheme } from 'vitepress'

/** RSS 图标：VitePress 的社交链接只接受图标名或内联 svg */
const RssIcon = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 448 512"><title>RSS</title><path d="M400 32H48C21.49 32 0 53.49 0 80v352c0 26.51 21.49 48 48 48h352c26.51 0 48-21.49 48-48V80c0-26.51-21.49-48-48-48zM112 416c-26.51 0-48-21.49-48-48s21.49-48 48-48s48 21.49 48 48s-21.49 48-48 48zm157.533 0h-34.335c-6.011 0-11.051-4.636-11.442-10.634c-5.214-80.05-69.243-143.92-149.123-149.123c-5.997-.39-10.633-5.431-10.633-11.441v-34.335c0-6.535 5.468-11.777 11.994-11.425c110.546 5.974 198.997 94.536 204.964 204.964c.352 6.526-4.89 11.994-11.425 11.994zm103.027 0h-34.334c-6.161 0-11.175-4.882-11.427-11.038c-5.598-136.535-115.204-246.161-251.76-251.76C68.882 152.949 64 147.935 64 141.774V107.44c0-6.454 5.338-11.664 11.787-11.432c167.83 6.025 302.21 141.191 308.205 308.205c.232 6.449-4.978 11.787-11.432 11.787z" fill="currentColor"></path></svg>`

/** 跨语言共用的 themeConfig；随语言变化的部分在 `locales.ts` 的各语言片段中 */
export const themeConfig: DefaultTheme.Config = {
  logo: '/logo.png',

  externalLinkIcon: true,

  // 该函数会序列化后发给客户端，必须自包含，不能引用模块内其他绑定
  editLink: {
    pattern: ({ filePath }) =>
      // wiki 子模块的页面回到 wiki 仓库编辑
      filePath.startsWith('repos/wiki/')
        ? `https://github.com/zotero-chinese/wiki/edit/main/${filePath.slice('repos/wiki/'.length)}`
        : `https://github.com/zotero-chinese/website/edit/main/src/${filePath}`,
    text: '在 GitHub 上修改此页',
  },

  // GitHub 图标由 NavSocialLinks 自行实现，故不在此声明
  socialLinks: [{ icon: { svg: RssIcon }, link: '/feed.xml', ariaLabel: 'RSS Feed' }],

  search: {
    provider: 'local',
    options: {
      // 只索引 wiki 文档：市场页是数据驱动的列表，已自带筛选与搜索
      _render(src, env, md) {
        if (!env.relativePath.startsWith('repos/wiki')) return ''
        const html = md.render(src, env)
        if (env.frontmatter?.search === false) return ''
        return html
      },
      locales: {
        root: {
          translations: {
            button: {
              buttonText: '搜索文档',
              buttonAriaLabel: '搜索文档',
            },
            modal: {
              noResultsText: '无法找到相关结果',
              resetButtonTitle: '清除查询条件',
              footer: {
                selectText: '选择',
                navigateText: '切换',
              },
            },
          },
        },
        en: {
          translations: {
            button: {
              buttonText: 'Search',
              buttonAriaLabel: 'Search',
            },
            modal: {
              noResultsText: 'No results found',
              resetButtonTitle: 'Clear search',
              footer: {
                selectText: 'to select',
                navigateText: 'to navigate',
              },
            },
          },
        },
      },
    },
  },

  docFooter: {
    prev: '上一页',
    next: '下一页',
  },

  outline: {
    label: '页面导航',
    level: [2, 3],
  },

  returnToTopLabel: '回到顶部',
  sidebarMenuLabel: '菜单',
  darkModeSwitchLabel: '主题',
  lightModeSwitchTitle: '切换到浅色模式',
  darkModeSwitchTitle: '切换到深色模式',
  notFound: {
    title: '页面未找到',
    quote: '从前有座山，山上有座庙，庙里有个页面，现在找不到...',
    linkText: '返回首页',
  },
}
