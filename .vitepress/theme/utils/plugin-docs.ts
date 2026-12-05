/** 查询辅助：`.data.ts` 运行时被替换为 `export const data`，无法提供具名导出 */
import { data as pluginDocs } from '../../node/market-plugins/data/plugin-docs.data.ts'
import type { PluginDoc } from '../../node/market-plugins/data/plugin-docs.data.ts'

/** 按插件仓库查文档页 URL，大小写不敏感 */
export function getPluginDocUrl(repo: string): string | undefined {
  return (pluginDocs as PluginDoc[]).find((d) => d.repo === repo.toLowerCase())?.url
}

export type { PluginDoc } from './plugin-docs.data.ts'
