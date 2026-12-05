/** 扫描 wiki `user-guide/plugins/` 的 frontmatter `plugin` 字段，建立「插件仓库 → 文档页」映射 */
import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'

/** 「插件仓库 → 文档页」映射的条目 */
export interface PluginDoc {
  /** 插件仓库，统一小写 */
  repo: string
  /** 如 /user-guide/plugins/better-notes */
  url: string
  /** 一级标题，缺省用文件名 */
  title: string
}

declare const data: PluginDoc[]
export { data }

export default {
  async load(): Promise<PluginDoc[]> {
    const docs: PluginDoc[] = []
    const files = globSync('src/repos/wiki/user-guide/plugins/**/*.md')
    for (const file of files) {
      const content = readFileSync(file, 'utf8')
      const repo = extractPluginRepo(content)
      if (!repo) continue
      const rel = file.replaceAll('\\', '/').split('user-guide/plugins/')[1]
      const url = `/user-guide/plugins/${rel.replace(/\.md$/, '').replace(/\/index$/, '/')}`
      docs.push({
        repo: repo.toLowerCase(),
        url,
        title: content.match(/^#\s+(.+)$/m)?.[1].trim() ?? path.basename(rel, '.md'),
      })
    }
    // 同一插件多页时，主文档（目录 index 页）优先
    return docs.sort((a, b) => {
      const aMain = a.url.endsWith('/') ? 0 : 1
      const bMain = b.url.endsWith('/') ? 0 : 1
      return aMain - bMain || a.url.length - b.url.length
    })
  },
}

/** 提取 frontmatter 的 `plugin` 字段 */
function extractPluginRepo(code: string): string | undefined {
  const fm = code.match(/^---\n([\s\S]*?)\n---/)
  if (!fm) return undefined
  const line = fm[1].match(/^plugin:\s*(.+)$/m)
  if (!line) return undefined
  return line[1].trim().replace(/^["']|["']$/g, '')
}
