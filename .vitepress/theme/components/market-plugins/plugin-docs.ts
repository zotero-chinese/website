import { data as pluginDocs } from '@data/plugin-docs.data'
import type { PluginDoc } from '@data/plugin-docs.data'

export type { PluginDoc }

/** 按插件仓库查文档页 URL，大小写不敏感 */
export function getPluginDocUrl(repo: string): string | undefined {
  return pluginDocs.find((d) => d.repo === repo.toLowerCase())?.url
}
