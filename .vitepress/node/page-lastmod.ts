import type { PageData } from 'vitepress'
import type { Translator } from './market-translators/data/translators.data.ts'
import type { PluginFullInfo } from './market-plugins/data/plugin-data.ts'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { getTransformedPlugins } from './market-plugins/data/plugin-data.ts'

const TRANSLATORS_DASHBOARD = path.resolve(
  '.vitepress/node/market-translators/data/raw/dashboard.json',
)

/** 插件列表页的源文件，更新时间取全部插件里最新的一次发布 */
const PLUGIN_LIST_PAGES = new Set(['plugins/index.md', 'en/plugins/index.md'])
/** 转换器列表页的源文件，更新时间取全部转换器里最近的一次更新 */
const TRANSLATOR_LIST_PAGES = new Set(['translators/index.md', 'en/translators/index.md'])

function toMs(raw: string | undefined): number | undefined {
  if (!raw) return undefined
  const ms = new Date(raw).getTime()
  return Number.isNaN(ms) ? undefined : ms
}

/** 列表页的更新时间备忘：数据是构建期常量，算一次即可 */
const latestByList = new Map<string, number | undefined>()

/** 全部插件里最新的一次发布 */
function latestPluginRelease(): number | undefined {
  let latest = 0
  for (const plugin of getTransformedPlugins()) {
    const ms = toMs(plugin.releases[0]?.releaseDate)
    if (ms && ms > latest) latest = ms
  }
  return latest || undefined
}

/**
 * 全部转换器里最近的一次更新。
 *
 * 转换器详情页的时间由 `page.git` 的更新日志提供（见 node/git/translator-git.ts），
 * 列表页没有对应的源文件，只能直接读数据。
 */
function latestTranslatorUpdate(): number | undefined {
  if (!existsSync(TRANSLATORS_DASHBOARD)) return undefined
  try {
    const dashboard = JSON.parse(readFileSync(TRANSLATORS_DASHBOARD, 'utf8')) as Record<
      string,
      Translator
    >
    let latest = 0
    for (const translator of Object.values(dashboard)) {
      const ms = toMs(translator.header?.lastUpdated)
      if (ms && ms > latest) latest = ms
    }
    return latest || undefined
  } catch {
    return undefined
  }
}

function latestForList(page: 'plugin' | 'translator'): number | undefined {
  if (!latestByList.has(page)) {
    latestByList.set(page, page === 'plugin' ? latestPluginRelease() : latestTranslatorUpdate())
  }
  return latestByList.get(page)
}

/**
 * 数据驱动的页面（插件、转换器的详情页与列表页）的更新时间。
 *
 * 一个动态路由模板文件承载数百个页面，查模板文件的提交时间会让这些页面共用同一个值；
 * 它们的内容实际随上游数据变化，因此时间优先取自数据本身。
 * 转换器详情页的 `page.git` 更新日志时间更精确（记录的是最近一次实际改动），
 * 仅在没有更新日志时才退回 `header.lastUpdated`。
 */
export function dataDrivenLastmod(pageData: PageData): number | undefined {
  const plugin = pageData.params?.plugin as PluginFullInfo | undefined
  if (plugin) return toMs(plugin.releases[0]?.releaseDate)

  const translator = pageData.params?.translator as Translator | undefined
  if (translator?.header && !pageData.git?.changelog?.length) {
    return toMs(translator.header.lastUpdated)
  }

  const filePath = pageData.filePath
  if (!filePath) return undefined
  if (PLUGIN_LIST_PAGES.has(filePath)) return latestForList('plugin')
  if (TRANSLATOR_LIST_PAGES.has(filePath)) return latestForList('translator')
  return undefined
}
