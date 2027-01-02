import type { Plugin, PluginContext } from 'vite'

const LOCAL_SEARCH_INDEX_REQUEST_PATH = '/@localSearchIndex'
const LOCALE_ENTRY_RE = /("(?:[^"\\]|\\.)*")\s*:\s*\(\)\s*=>\s*import\(/g
const EXPORT_DEFAULT_PREFIX = 'export default '

type LoadHandler = (this: PluginContext, id: string) => unknown
type LoadHook = LoadHandler | { filter?: unknown; handler: LoadHandler }

function parseLocales(code: string): string[] {
  const locales: string[] = []
  for (const match of code.matchAll(LOCALE_ENTRY_RE)) {
    const locale = JSON.parse(match[1]) as string
    if (!locales.includes(locale)) locales.push(locale)
  }
  return locales
}

function extractIndexJson(code: string): string {
  if (!code.startsWith(EXPORT_DEFAULT_PREFIX)) {
    throw new Error('Unexpected VitePress search index module format')
  }
  return JSON.parse(code.slice(EXPORT_DEFAULT_PREFIX.length)) as string
}

/** 生成按 locale 运行时 fetch 稳定 JSON 的索引入口，替代 VitePress 的 hashed JS 索引 chunk */
export function createSearchIndexRuntimeModule(locales: string[]): string {
  const entries = locales.map(
    (locale) =>
      `${JSON.stringify(locale)}: () => load(${JSON.stringify(
        `site-data/search-index-${encodeURIComponent(locale)}.json`,
      )})`,
  )
  return [
    'const cache = new Map()',
    'function load(path) {',
    '  let pending = cache.get(path)',
    '  if (!pending) {',
    '    pending = fetch(import.meta.env.BASE_URL + path, { cache: "no-cache" })',
    '      .then(async (response) => {',
    '        if (!response.ok) {',
    '          throw new Error("Failed to load search index (" + response.status + "): " + path)',
    '        }',
    '        return { default: await response.text() }',
    '      })',
    '      .catch((error) => {',
    '        cache.delete(path)',
    '        throw error',
    '      })',
    '    cache.set(path, pending)',
    '  }',
    '  return pending',
    '}',
    `export default {${entries.join(',')}}`,
    '',
  ].join('\n')
}

function getLoadHandler(hook: LoadHook | undefined): LoadHandler | undefined {
  if (typeof hook === 'function') return hook
  return hook?.handler
}

function replaceLoadHandler(hook: LoadHook, handler: LoadHandler): LoadHook {
  if (typeof hook === 'function') return handler
  return { ...hook, handler }
}

/**
 * 把 VitePress 本地搜索索引从 JS chunk 改为稳定的 `site-data/search-index-<locale>.json`。
 * VPLocalSearchBox 仍通过原虚拟模块加载，但模块内容变为运行时 fetch；内容更新不再改变 JS chunk hash。
 */
export function SearchIndexData(): Plugin {
  return {
    name: 'zotero-chinese:search-index-data',
    apply: 'build',
    configResolved(config) {
      const localSearch = config.plugins.find((plugin) => plugin.name === 'vitepress:local-search')
      const loadHook = localSearch?.load as LoadHook | undefined
      const originalLoad = getLoadHandler(loadHook)
      if (!loadHook || !originalLoad) return

      const wrappedLoad: LoadHandler = async function (id) {
        const path = id.replace(/\?.*$/, '')
        if (path !== LOCAL_SEARCH_INDEX_REQUEST_PATH) {
          return originalLoad.call(this, id)
        }

        const code = await originalLoad.call(this, id)
        if (typeof code !== 'string') return code
        const locales = parseLocales(code)
        if (locales.length === 0) return code

        for (const locale of locales) {
          const localeCode = await originalLoad.call(
            this,
            `${LOCAL_SEARCH_INDEX_REQUEST_PATH}${locale}`,
          )
          if (typeof localeCode !== 'string') continue
          if (!config.build.ssr) {
            this.emitFile({
              type: 'asset',
              fileName: `site-data/search-index-${encodeURIComponent(locale)}.json`,
              source: extractIndexJson(localeCode),
            })
          }
        }

        return createSearchIndexRuntimeModule(locales)
      }

      localSearch.load = replaceLoadHandler(loadHook, wrappedLoad)
    },
  }
}
