import { copyFileSync, mkdirSync } from 'node:fs'
import { glob } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'

/**
 * 把 CSL 样式文件复制到 Vite 的 `publicDir`（`src/public/styles`），
 * 由 Vite 原生机制提供访问，dev 与构建行为一致。
 */
export function CslAssets(): Plugin {
  const cslSourceDir = 'src/repos/styles/src'

  async function copyToPublicDir(publicDir: string) {
    const cslFiles = await Array.fromAsync(glob(`${cslSourceDir}/**/*.csl`))
    for (const file of cslFiles) {
      // glob 在 Windows 上可能返回反斜杠路径，需规范化为正斜杠
      const relative = file.split(/[\\/]/).join('/').replace(`${cslSourceDir}/`, '')
      const dest = resolve(publicDir, 'styles', relative)
      mkdirSync(dirname(dest), { recursive: true })
      copyFileSync(file, dest)
    }
  }

  return {
    name: 'zotero-chinese:csl-assets',
    async configResolved(config) {
      await copyToPublicDir(config.publicDir)
    },
  }
}
