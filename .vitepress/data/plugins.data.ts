import type { PluginInfo } from '../shared/plugin-types.ts'
import { readRawPlugins, toPluginSummary, transformPlugins } from './plugin-source.ts'

declare const data: PluginInfo[]
export { data }

export default {
  async load() {
    return transformPlugins(readRawPlugins()).map(toPluginSummary)
  },
}
