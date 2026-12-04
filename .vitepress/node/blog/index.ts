/** 博客板块的站点配置片段 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = ['repos/blog/README.md']

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {
  'repos/blog/posts/:id+': 'blog/posts/:id+',
}
