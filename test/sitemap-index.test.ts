import { describe, expect, it } from 'vite-plus/test'
import { isFeedPage } from '../.vitepress/node/page-kind.ts'
import { filterItems, itemKey, transformItems } from '../.vitepress/node/sitemap.ts'
import { getPage, normalizeKey, recordPage, resetPages } from '../.vitepress/node/site-index.ts'

/** 构造一个最小可用的 `pageData`，`rawTitle` 由 SEO 片段写入 */
function fakePage(options: {
  relativePath: string
  filePath: string
  title?: string
  rawTitle?: string
  description?: string
  indexable?: boolean
  lastmod?: number
  date?: string
  draft?: boolean
  contributors?: string[]
  params?: Record<string, unknown>
}) {
  const title = options.title ?? '标题'
  const pageData = {
    relativePath: options.relativePath,
    filePath: options.filePath,
    title,
    // 真实流程里由 `attachSEOPageMeta` 写入，这里直接给
    rawTitle: options.rawTitle ?? title,
    description: options.description ?? '描述',
    frontmatter: { date: options.date, draft: options.draft },
    params: options.params,
    // 真实流程里由 `transformGitPageData` 写入；更新时间取自 changelog 首条
    git:
      options.contributors || options.lastmod
        ? {
            contributors: options.contributors?.map((name) => ({ name })),
            changelog: options.lastmod ? [{ time: options.lastmod }] : undefined,
          }
        : undefined,
  }
  // 类型在测试里不重要，只验证取值与拼装逻辑
  return pageData as never
}

/** 记一页并取回它的索引条目 */
function record(options: Parameters<typeof fakePage>[0]) {
  recordPage(fakePage(options) as never)
  return getPage(normalizeKey(options.relativePath))
}

describe('site index', () => {
  it('normalizes both pageData paths and sitemap entries to the same key', () => {
    // 记录时用 relativePath（rewrites 后），查询时用 sitemap 条目，两者形状不同
    expect(normalizeKey('index.md')).toBe('')
    expect(normalizeKey('about.md')).toBe('about')
    expect(normalizeKey('plugins/index.md')).toBe('plugins/')
    expect(normalizeKey('user-guide/install.md')).toBe('user-guide/install')

    // sitemap 条目不带 .md；`/` 前缀与 `.html` 后缀都要能吸收
    expect(itemKey('about')).toBe('about')
    expect(itemKey('plugins/')).toBe('plugins/')
    expect(itemKey('/about')).toBe('about')
    expect(itemKey('about.html')).toBe('about')
    expect(itemKey('https://zotero-chinese.com/about')).toBe('about')
  })

  it('reads lastmod and rawTitle off pageData rather than taking them as arguments', () => {
    resetPages()
    const page = record({
      relativePath: 'user-guide/install.md',
      filePath: 'repos/wiki/user-guide/install.md',
      title: 'Zotero 安装',
      rawTitle: '安装',
      lastmod: 1_700_000_000_000,
    })
    expect(page?.lastmod).toBe(1_700_000_000_000)
    expect(page?.rawTitle).toBe('安装')
    expect(page?.description).toBe('描述')
  })

  it('only treats wiki docs and blog posts as feed pages', () => {
    expect(isFeedPage('repos/wiki/user-guide/install.md')).toBe(true)
    expect(isFeedPage('repos/blog/posts/zotero-8.md')).toBe(true)
    // 只按目录形态判断；`repos/wiki/README.md` 这类仍算内容页形态，
    // 是否收录由 `isIndexable` 另行把关（`recordPage` 里取与）
    expect(isFeedPage('repos/wiki/README.md')).toBe(true)
    // 博客的列表页与数据文件不在 `posts/` 下
    expect(isFeedPage('repos/blog/index.md')).toBe(false)
    expect(isFeedPage('repos/blog/posts.data.ts')).toBe(false)
    expect(isFeedPage('about.md')).toBe(false)
  })

  it('derives both indexable and feed from pageData alone', () => {
    resetPages()
    // 同目录下的行为准则具备内容页形态，但不是可收录页面，因此不进订阅源
    expect(
      record({
        relativePath: 'wiki/code_of_conduct.md',
        filePath: 'repos/wiki/code_of_conduct.md',
      }),
    ).toMatchObject({ indexable: false, feed: false })
    // 草稿是内容页但不应发布
    expect(
      record({
        relativePath: 'blog/posts/draft-post.md',
        filePath: 'repos/blog/posts/draft-post.md',
        draft: true,
      }),
    ).toMatchObject({ indexable: true, feed: false })
    // 正常文章两条皆真
    expect(
      record({ relativePath: 'blog/posts/zotero-8.md', filePath: 'repos/blog/posts/zotero-8.md' }),
    ).toMatchObject({ indexable: true, feed: true })
  })

  it('uses git contributors as the author list (frontmatter authors already merged there)', () => {
    resetPages()
    const page = record({
      relativePath: 'blog/posts/zotero-8.md',
      filePath: 'repos/blog/posts/zotero-8.md',
      contributors: ['Northword', 'YDX-2147483647'],
    })
    expect(page?.authors).toEqual(['Northword', 'YDX-2147483647'])
  })

  it('takes a plugin detail page time from its latest release, not from the template file', () => {
    resetPages()
    // 一个模板文件承载全部插件详情页，查模板的提交时间会让所有页面共用一个值
    const page = record({
      relativePath: 'plugins/00sapo/zotero-sidebrowser.md',
      filePath: 'plugins/[owner]/[repo].md',
      params: { plugin: { releases: [{ releaseDate: '2026-10-01T08:00:00Z' }] } },
    })
    expect(page?.lastmod).toBe(Date.parse('2026-10-01T08:00:00Z'))
  })

  it('falls back to the translator update time only without a changelog', () => {
    resetPages()
    const params = { translator: { header: { lastUpdated: '2026-09-02T00:00:00Z' } } }
    expect(
      record({
        relativePath: 'translators/abc.md',
        filePath: 'translators/[translatorID].md',
        params,
      })?.lastmod,
    ).toBe(Date.parse('2026-09-02T00:00:00Z'))

    // 有更新日志时时间更精确，不再退回 `header.lastUpdated`
    resetPages()
    const lastmod = Date.UTC(2026, 8, 2)
    expect(
      record({
        relativePath: 'translators/abc.md',
        filePath: 'translators/[translatorID].md',
        params,
        lastmod,
      })?.lastmod,
    ).toBe(lastmod)
  })

  it('ignores malformed data dates and keeps the git fallback', () => {
    resetPages()
    const lastmod = Date.UTC(2026, 2, 8)
    const page = record({
      relativePath: 'plugins/00sapo/zotero-sidebrowser.md',
      filePath: 'plugins/[owner]/[repo].md',
      params: { plugin: { releases: [{ releaseDate: '' }] } },
      lastmod,
    })
    expect(page?.lastmod).toBe(lastmod)
  })
})

describe('sitemap items', () => {
  it('drops unreachable pages and duplicates', () => {
    resetPages()
    const items = [
      { url: 'about' },
      { url: 'about' },
      { url: 'AGENTS' },
      { url: 'README' },
      { url: 'public/readme' },
      { url: 'plugins/' },
    ]
    expect(filterItems(items).map((item) => item.url)).toEqual(['about', 'plugins/'])
  })

  it('prefers the recorded page when deciding whether a path is indexable', async () => {
    resetPages()
    // 索引里查得到的页面按记录的 `isIndexable` 判定，而不是看路径正则
    record({ relativePath: 'README.md', filePath: 'README.md' })
    record({ relativePath: 'about.md', filePath: 'about.md' })
    const kept = await transformItems([{ url: 'README' }, { url: 'about' }])
    expect(kept.map((item) => item.url)).toEqual(['about'])
  })

  it('writes lastmod as an ISO string and keeps hreflang links intact', async () => {
    resetPages()
    const lastmod = Date.UTC(2026, 0, 24)
    // 用非数据驱动的页面，免得时间来自插件数据而不是这里记的值
    record({ relativePath: 'styles/index.md', filePath: 'styles/index.md', lastmod })

    const links = [{ url: 'https://zotero-chinese.com/en/styles/', lang: 'en-US' }]
    const [item] = await transformItems([{ url: 'styles/', links }])

    expect(item).toMatchObject({ url: 'styles/', lastmod: new Date(lastmod).toISOString() })
    // 语言互链不能丢，否则 sitemap 里的 hreflang 会消失
    expect((item as { links: unknown }).links).toEqual(links)
  })

  it('falls back to the source page for locale paths without their own file', async () => {
    resetPages()
    const lastmod = Date.UTC(2026, 1, 1)
    record({ relativePath: 'styles/index.md', filePath: 'styles/index.md', lastmod })

    // `en/styles/index.md` 是独立源文件（无 git 历史），回退到 `styles/` 的时间
    const [item] = await transformItems([{ url: 'en/styles/' }])
    expect(item).toMatchObject({ lastmod: new Date(lastmod).toISOString() })
  })
})
