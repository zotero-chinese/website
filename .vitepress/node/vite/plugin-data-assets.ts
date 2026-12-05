import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { readRawPlugins, transformPlugins } from '../../data/plugin-source.ts'

const pluginsOut = path.resolve('src/public/plugin-data')

/** 为每个插件生成一份完整数据（含全部版本与下载信息），供下载弹窗按需 fetch */
export function PluginDataAssets(): Plugin {
  return {
    name: 'zotero-chinese:plugin-data-assets',
    buildStart() {
      rmSync(pluginsOut, { recursive: true, force: true })
      mkdirSync(pluginsOut, { recursive: true })

      const plugins = transformPlugins(readRawPlugins())
      for (const plugin of plugins) {
        const file = path.join(pluginsOut, `${plugin.repo}.json`)
        mkdirSync(path.dirname(file), { recursive: true })
        writeFileSync(file, JSON.stringify(plugin))
      }
      console.log(`🎨 Generated ${plugins.length} plugin data files`)
    },
  }
}
