import { describe, expect, it } from 'vite-plus/test'
import { applyPageLastUpdated } from '../.vitepress/node/page-lastmod.ts'
import { isFeedPage } from '../.vitepress/node/page-kind.ts'
import { filterItems, itemKey, transformItems } from '../.vitepress/node/sitemap.ts'
import { getPage, normalizeKey, recordPage, resetPages } from '../.vitepress/node/site-index.ts'

function fakePage(options: {
  relativePath: string
  filePath: string
  title?: string
  rawTitle?: string
  lastUpdated?: number
  draft?: boolean
  contributors?: string[]
  params?: Record<string, unknown>
  frontmatter?: Record<string, unknown>
}) {
  const title = options.title ?? '标题'
  const pageData = {
    relativePath: options.relativePath,
    filePath: options.filePath,
    title,
    rawTitle: options.rawTitle ?? title,
    description: '描述',
    frontmatter: { draft: options.draft, ...options.frontmatter },
    params: options.params,
    lastUpdated: options.lastUpdated,

    git:
      options.contributors || options.lastUpdated
        ? {
            contributors: options.contributors?.map((name) => ({ name })),
            changelog: options.lastUpdated ? [{ time: options.lastUpdated }] : undefined,
          }
        : undefined,
  }
  return pageData as never
}

function record(options: Parameters<typeof fakePage>[0]) {
  recordPage(fakePage(options) as never)
  return getPage(normalizeKey(options.relativePath))
}

describe('site index', () => {
  it('normalizes both pageData paths and sitemap entries to the same key', () => {
    expect(normalizeKey('index.md')).toBe('')
    expect(normalizeKey('about.md')).toBe('about')
    expect(normalizeKey('plugins/index.md')).toBe('plugins/')
    expect(normalizeKey('user-guide/install.md')).toBe('user-guide/install')

    expect(itemKey('about')).toBe('about')
    expect(itemKey('plugins/')).toBe('plugins/')
    expect(itemKey('/about')).toBe('about')
    expect(itemKey('about.html')).toBe('about')
    expect(itemKey('https://zotero-chinese.com/about')).toBe('about')
  })

  it('reads the page update time and rawTitle off pageData rather than as arguments', () => {
    resetPages()
    const page = record({
      relativePath: 'user-guide/install.md',
      filePath: 'repos/wiki/user-guide/install.md',
      title: 'Zotero 安装',
      rawTitle: '安装',
      lastUpdated: 1_700_000_000_000,
    })
    expect(page?.lastUpdated).toBe(1_700_000_000_000)
    expect(page?.rawTitle).toBe('安装')
  })

  it('only treats wiki docs and blog posts as feed pages', () => {
    expect(isFeedPage('repos/wiki/user-guide/install.md')).toBe(true)
    expect(isFeedPage('repos/blog/posts/zotero-8.md')).toBe(true)
    expect(isFeedPage('repos/wiki/README.md')).toBe(true)
    expect(isFeedPage('repos/blog/index.md')).toBe(false)
    expect(isFeedPage('repos/blog/posts.data.ts')).toBe(false)
    expect(isFeedPage('about.md')).toBe(false)
  })

  it('derives both indexable and feed from pageData alone', () => {
    resetPages()
    expect(
      record({
        relativePath: 'wiki/code_of_conduct.md',
        filePath: 'repos/wiki/code_of_conduct.md',
      }),
    ).toMatchObject({ indexable: false, feed: false })
    expect(
      record({
        relativePath: 'blog/posts/draft-post.md',
        filePath: 'repos/blog/posts/draft-post.md',
        draft: true,
      }),
    ).toMatchObject({ indexable: true, feed: false })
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

  it('records the page update time computed on pageData', () => {
    resetPages()
    const time = Date.parse('2026-10-01T08:00:00Z')
    const page = record({
      relativePath: 'plugins/00sapo/zotero-sidebrowser.md',
      filePath: 'plugins/[owner]/[repo].md',
      params: { plugin: { lastUpdated: '2026-10-01T08:00:00Z' } },
      lastUpdated: time,
    })
    expect(page?.lastUpdated).toBe(time)
  })
})

describe('page update time', () => {
  function updatedAt(options: Parameters<typeof fakePage>[0]) {
    const pageData = fakePage(options) as { lastUpdated?: number }
    applyPageLastUpdated(pageData as never)
    return pageData.lastUpdated
  }

  it('takes a plugin detail page time from its latest release, not from the template file', () => {
    const time = Date.parse('2026-10-01T08:00:00Z')
    expect(
      updatedAt({
        relativePath: 'plugins/00sapo/zotero-sidebrowser.md',
        filePath: 'plugins/[owner]/[repo].md',
        params: { plugin: { lastUpdated: '2026-10-01T08:00:00Z' } },
      }),
    ).toBe(time)
  })

  it('prefers the git changelog, so style pages take commits rather than metadata dates', () => {
    const time = Date.UTC(2026, 7, 10)
    expect(
      updatedAt({
        relativePath: 'styles/chinese/gb-t-7714-2015-numeric.md',
        filePath: 'repos/styles/src/chinese/gb-t-7714-2015-numeric.md',
        frontmatter: { styleData: { updated: '2026-08-09T17:19:20+08:00' } },
        lastUpdated: time,
      }),
    ).toBe(time)
  })

  it('falls back to the translator update time when there is no changelog', () => {
    const params = { translator: { header: { lastUpdated: '2026-09-02T00:00:00Z' } } }
    expect(
      updatedAt({
        relativePath: 'translators/abc.md',
        filePath: 'translators/[translatorID].md',
        params,
      }),
    ).toBe(Date.parse('2026-09-02T00:00:00Z'))
  })

  it('ignores an unparsable date instead of inventing a page time', () => {
    expect(
      updatedAt({
        relativePath: 'translators/abc.md',
        filePath: 'translators/missing.md',
        params: { translator: { header: { lastUpdated: '' } } },
      }),
    ).toBeUndefined()
  })

  it('never leaves a plugin list page without a time', () => {
    for (const filePath of ['plugins/index.md', 'en/plugins/index.md']) {
      expect(Number.isFinite(updatedAt({ relativePath: filePath, filePath })), filePath).toBe(true)
    }
  })

  it('honours the frontmatter override, including turning the time off', () => {
    const time = Date.UTC(2026, 4, 6)
    expect(
      updatedAt({
        relativePath: 'example.md',
        filePath: 'example.md',
        frontmatter: { lastUpdated: new Date(time) },
      }),
    ).toBe(time)
    expect(
      updatedAt({
        relativePath: 'example.md',
        filePath: 'example.md',
        frontmatter: { lastUpdated: false },
      }),
    ).toBeUndefined()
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
    record({ relativePath: 'README.md', filePath: 'README.md' })
    record({ relativePath: 'about.md', filePath: 'about.md' })
    const kept = await transformItems([{ url: 'README' }, { url: 'about' }])
    expect(kept.map((item) => item.url)).toEqual(['about'])
  })

  it('keeps the lastmod VitePress already wrote and the hreflang links', async () => {
    resetPages()
    const lastmod = new Date(Date.UTC(2026, 0, 24)).toISOString()
    const links = [{ url: 'https://zotero-chinese.com/en/styles/', lang: 'en-US' }]
    const [item] = await transformItems([{ url: 'styles/', lastmod, links }])

    expect(item).toEqual({ url: 'styles/', lastmod, links })
  })
})
