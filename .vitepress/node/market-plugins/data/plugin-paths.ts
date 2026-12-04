import { getTransformedPlugins } from './plugin-data.ts'
import type { PluginFullInfo } from './plugin-data.ts'

export interface RelatedPluginItem {
  repo: string
  name: string
  nameZh?: string
  summaryZh?: string
  description: string
  stars: number
  authorName: string
}

export interface PluginDetailPathParams {
  owner: string
  repo: string
  plugin: PluginFullInfo
  related: RelatedPluginItem[]
}

/**
 * 为插件详情页动态路由（`/plugins/[owner]/[repo]` 与 `/en/plugins/[owner]/[repo]`）
 * 生成全量静态路径与精简的相关插件列表。
 */
export function buildPluginDetailPaths(): Array<{ params: PluginDetailPathParams }> {
  const plugins = getTransformedPlugins()

  return plugins
    .filter((p) => p.repo.includes('/'))
    .map((plugin) => {
      const [owner, repo] = plugin.repo.split('/')
      const baseTags = new Set(plugin.tags.map((t) => t.replace(/_zh|_en/, '')))

      const related = plugins
        .filter((other) => other.repo !== plugin.repo)
        .map((other) => {
          let score = 0
          if (other.author.name === plugin.author.name) score += 50
          for (const tag of other.tags) {
            const cleanTag = tag.replace(/_zh|_en/, '')
            if (cleanTag !== 'favorite' && baseTags.has(cleanTag)) score += 10
          }
          return { other, score }
        })
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score || b.other.stars - a.other.stars)
        .slice(0, 6)
        .map(({ other }) => ({
          repo: other.repo,
          name: other.name,
          nameZh: other.nameZh,
          summaryZh: other.summaryZh,
          description: other.description,
          stars: other.stars,
          authorName: other.author.name,
        }))

      return {
        params: {
          owner,
          repo,
          plugin,
          related,
        },
      }
    })
}
