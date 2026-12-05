import { getTransformedPlugins, toPluginSummary } from './plugin-data.ts'
import type { PluginInfo } from './plugin-data.ts'

// 索引页只下发精简数据，完整数据由 PluginDataAssets 生成到 public/plugin-data/<repo>.json
declare const data: PluginInfo[]
export { data }

export default {
  async load() {
    return getTransformedPlugins().map(toPluginSummary)
  },
}
