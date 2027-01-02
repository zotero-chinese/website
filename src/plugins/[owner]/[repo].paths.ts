// paths 文件由 Vite 的 config loader 单独打包，不走站点的别名，故用相对路径
import { loadPluginDocs } from '../../../.vitepress/data/plugin-doc-source.ts'
import { readRawPlugins, transformPlugins } from '../../../.vitepress/data/plugin-source.ts'
import type { PluginFullInfo } from '../../../.vitepress/shared/plugin-types.ts'

/** 插件详情页参数：当前插件，以及按作者与标签推断的相关插件 */
interface PluginDetailPathParams {
  owner: string
  repo: string
  plugin: PluginFullInfo
  docUrl?: string
  related: Array<{
    repo: string
    name: string
    nameZh?: string
    description: string
    summaryZh?: string
    stars: number
  }>
}

function buildPluginDetailPaths(): Array<{ params: PluginDetailPathParams }> {
  const plugins = transformPlugins(readRawPlugins()).filter((p) => p.repo.includes('/'))
  const docs = loadPluginDocs()

  return plugins.map((plugin) => {
    const [owner, repo] = plugin.repo.split('/')
    const baseTags = new Set(plugin.tags.map((t) => t.replace(/_zh|_en/, '')))

    const related = plugins
      .filter((other) => other.repo !== plugin.repo)
      .map((other) => {
        let score = other.author.name === plugin.author.name ? 50 : 0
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
        description: other.description,
        summaryZh: other.summaryZh,
        stars: other.stars,
      }))

    const docUrl = docs.find((doc) => doc.repo === plugin.repo.toLowerCase())?.url
    return { params: { owner, repo, plugin, docUrl, related } }
  })
}

export default {
  paths() {
    return buildPluginDetailPaths()
  },
}
