/** 博客板块在站点配置中的片段。 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = []

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {
  'repos/blog/posts/:id+': 'blog/posts/:id+',
}

/**
 * 博客板块落地页的专属描述。
 */
export const landingDescriptions: Record<string, string> = {
  'blog/index.md': 'Zotero 中文社区的博客，发布版本更新说明、插件与样式动态以及社区活动记录。',
  'repos/blog/index.md': 'Zotero 中文社区博客文章归档，包含版本更新说明与社区动态。',
}
