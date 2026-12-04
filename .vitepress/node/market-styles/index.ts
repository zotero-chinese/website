/** CSL 样式板块在站点配置中的片段。 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = ['repos/styles/src/index.md']

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {
  'repos/styles/src/:id+': 'styles/:id+',
}
