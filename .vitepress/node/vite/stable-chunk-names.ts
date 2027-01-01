import type { PreRenderedChunk } from 'rolldown'
import type { Plugin } from 'vite'

/**
 * 四个由 theme 动态 import 的懒加载入口 chunk：
 * 固定输出路径（去掉 `[hash]`），避免内容/数据变化通过 import 字符串传播导致全站 chunk 失效。
 * 配合 `src/public/_headers` 中的 `cache-control: no-cache` 使用。
 */
export const STABLE_CHUNK_NAMES: ReadonlySet<string> = new Set([
  'VPLocalSearchBox',
  'Market',
  'Giscus',
  'Banner',
])

type ChunkFileNamesOption = string | ((chunkInfo: PreRenderedChunk) => string)

function wrapChunkFileNames(
  existing: ChunkFileNamesOption | undefined,
  assetsDir: string,
  stableNames: ReadonlySet<string>,
): (chunkInfo: PreRenderedChunk) => string {
  const stablePattern = `${assetsDir}/chunks/[name].js`
  const defaultPattern = `${assetsDir}/chunks/[name].[hash].js`

  return (chunkInfo: PreRenderedChunk) => {
    if (stableNames.has(chunkInfo.name)) {
      return stablePattern
    }
    if (typeof existing === 'function') {
      return existing(chunkInfo)
    }
    return existing ?? defaultPattern
  }
}

export function StableChunkNames(stableNames: ReadonlySet<string> = STABLE_CHUNK_NAMES): Plugin {
  return {
    name: 'zotero-chinese:stable-chunk-names',
    configResolved(config) {
      const assetsDir = config.build.assetsDir || 'assets'
      const rollupOptions = config.build.rollupOptions
      if (!rollupOptions) return

      const outputs = Array.isArray(rollupOptions.output)
        ? rollupOptions.output
        : rollupOptions.output
          ? [rollupOptions.output]
          : []

      for (const output of outputs) {
        output.chunkFileNames = wrapChunkFileNames(
          output.chunkFileNames as ChunkFileNamesOption | undefined,
          assetsDir,
          stableNames,
        )
      }
    },
  }
}
