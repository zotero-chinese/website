/** CSL 样式板块在站点配置中的片段。 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = [
  // 样式仓库自身的工程文件，不是站点内容
  'repos/styles/*.md',
  'repos/styles/.github/**',
  'repos/styles/.gitee/**',
  'repos/styles/lib/**',
  'repos/styles/.vitepress/**',
  'repos/styles/src/index.md',
  'repos/styles/src/**/items.md',
]

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {
  'repos/styles/src/:id+': 'styles/:id+',
}
