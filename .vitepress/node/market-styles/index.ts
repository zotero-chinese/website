/** CSL 样式板块在站点配置中的片段。 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = [
  'repos/styles/src/index.md',
  // 子模块的说明文件与测试夹具，站内无入口也不是站点页面
  'repos/styles/README.md',
  'repos/styles/CONTRIBUTING.md',
  'repos/styles/lib/locales/README.md',
  'repos/styles/lib/locales/CONTRIBUTING.md',
  'repos/styles/src/*/spec.md',
  'repos/styles/src/*/expected.md',
  'repos/styles/src/*/items.md',
]

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {
  'repos/styles/src/:id+': 'styles/:id+',
}
