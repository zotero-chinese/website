/** wiki 板块（百科全书）的站点配置片段，内容来自 `src/repos/wiki` 子模块 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = [
  'repos/wiki/index.md',
  // 与 `repos/wiki/user-guide/index.md` 经 rewrites 后同为 `/user-guide/`，会产生重复页面
  'en/wiki/**',
  // 子模块的仓库说明与协作文档，站内无入口
  'repos/wiki/AGENTS.md',
  'repos/wiki/README.md',
  'repos/wiki/assets/icons/README.md',
]

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {
  'repos/wiki/:id+': ':id+',
  'en/wiki/:id+': ':id+',
}
