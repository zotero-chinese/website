import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { readRawPlugins, type RawPlugin } from '../data/plugin-source.ts'

// 别名页不加入站点索引，旧书签中的 Zotero 版本和下载区锚点照常生效。
export function writePluginRedirects(
  outDir: string,
  plugins: Pick<RawPlugin, 'repo' | 'aliases'>[] = readRawPlugins(),
) {
  const repoPath = /^[\w-]+\/[\w-][\w.-]*$/
  for (const { repo, aliases } of plugins) {
    if (!aliases || !repoPath.test(repo)) continue
    for (const alias of aliases) {
      if (!repoPath.test(alias) || alias === repo) continue
      for (const prefix of ['/plugins/', '/en/plugins/']) {
        const file = path.join(outDir, prefix, `${alias}.html`)
        if (existsSync(file)) continue
        const target = prefix + repo
        mkdirSync(path.dirname(file), { recursive: true })
        writeFileSync(
          file,
          `<!doctype html>
<meta charset="utf-8">
<link rel="canonical" href="${target}">
<script>location.replace('${target}' + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript>
<a href="${target}">${repo}</a>`,
        )
      }
    }
  }
}
