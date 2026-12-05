import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { styleKey } from '../../data/style-key.ts'

const stylesRoot = path.resolve('src/repos/styles/src')
const stylesOut = path.resolve('src/public/styles-data')

/** 为每个 CSL 样式生成一份完整数据（含 citations/bibliography），供详情页与悬浮预览按需 fetch */
export function StyleDataAssets(): Plugin {
  return {
    name: 'zotero-chinese:style-data-assets',
    buildStart() {
      rmSync(stylesOut, { recursive: true, force: true })
      mkdirSync(stylesOut, { recursive: true })

      const dirs = readdirSync(stylesRoot, { withFileTypes: true }).filter((d) => d.isDirectory())
      for (const dir of dirs) {
        const metaPath = path.join(stylesRoot, dir.name, 'metadata.json')
        if (!existsSync(metaPath)) continue
        writeFileSync(path.join(stylesOut, `${styleKey(dir.name)}.json`), readFileSync(metaPath))
      }
      console.log(`🎨 Generated ${dirs.length} style data files`)
    },
  }
}
