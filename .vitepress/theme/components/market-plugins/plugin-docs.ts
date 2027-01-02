import type { PluginDoc } from '@shared/site-data'

export type { PluginDoc }

/** 按插件仓库查文档页 URL，大小写不敏感 */
export function getPluginDocUrl(repo: string, docs: PluginDoc[]): string | undefined {
  return docs.find((d) => d.repo === repo.toLowerCase())?.url
}
