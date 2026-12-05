import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

let cached: number | undefined

/** 插件商店数据的抓取时间（毫秒），由抓取脚本生成；数据未抓取时为 undefined */
export function getUpdateTime(): number | undefined {
  if (cached !== undefined) return cached
  const file = path.resolve('.vitepress/data/raw/update-time.json')
  if (!existsSync(file)) return undefined
  try {
    const { lastUpdate } = JSON.parse(readFileSync(file, 'utf8')) as { lastUpdate?: string }
    const time = lastUpdate ? Date.parse(lastUpdate) : Number.NaN
    cached = Number.isNaN(time) ? undefined : time
    return cached
  } catch {
    return undefined
  }
}
