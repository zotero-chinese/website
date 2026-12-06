import { copyFileSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { glob } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'

/** 社区资料子模块的产物目录，其内容原样发布到 `/community` 下 */
const COMMUNITY_GENERATED_DIR = 'src/repos/community/generated'

/**
 * 把 community 子模块的产物复制到 Vite 的 `publicDir`（`src/public/community`），
 * 由 Vite 原生机制提供访问，dev 与构建行为一致。
 *
 * 站点各处按 `/community/...` 引用：页面 Git 信息用 `avatars/<github>.png`，
 * 贡献者页用 `contributors/<repo>.svg`。
 */
export function CommunityAssets(): Plugin {
  async function copyToPublicDir(publicDir: string) {
    const dest = resolve(publicDir, 'community')
    // 先清理，避免子模块里删掉的头像残留到上一次构建的产物中
    rmSync(dest, { recursive: true, force: true })

    const files = await Array.fromAsync(glob(`${COMMUNITY_GENERATED_DIR}/**/*`))
    for (const file of files) {
      if (!statSync(file).isFile()) continue
      // glob 在 Windows 上可能返回反斜杠路径，需规范化为正斜杠
      const relative = file.split(/[\\/]/).join('/').replace(`${COMMUNITY_GENERATED_DIR}/`, '')
      const target = resolve(dest, relative)
      mkdirSync(dirname(target), { recursive: true })
      copyFileSync(file, target)
    }
  }

  return {
    name: 'zotero-chinese:community-assets',
    async configResolved(config) {
      await copyToPublicDir(config.publicDir)
    },
  }
}
