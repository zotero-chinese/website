import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const localPath = path.resolve('.vitepress/node/market-plugins/data/raw/update-time.json')

/** 插件商店数据的抓取时间（毫秒），由抓取脚本生成；数据未抓取时为 undefined */
export function updateTimeMs(): number | undefined {
  if (!existsSync(localPath)) return undefined
  try {
    const { lastUpdate } = JSON.parse(readFileSync(localPath, 'utf8')) as { lastUpdate?: string }
    const ms = lastUpdate ? Date.parse(lastUpdate) : Number.NaN
    return Number.isNaN(ms) ? undefined : ms
  } catch {
    return undefined
  }
}
