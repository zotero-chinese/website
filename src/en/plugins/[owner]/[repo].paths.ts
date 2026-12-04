// paths 文件由 Vite 的 config loader 单独打包，不走站点的 @node 别名，故用相对路径
import { buildPluginDetailPaths } from '../../../../.vitepress/node/market-plugins/data/plugin-paths.ts'

export default {
  paths() {
    return buildPluginDetailPaths()
  },
}
