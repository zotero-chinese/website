import type { PageData } from 'vitepress'
import { describe, expect, it } from 'vite-plus/test'
import { dataDrivenLastmod } from '../.vitepress/node/page-lastmod.ts'

/** 只关心与更新时间相关的字段，其余一律留空 */
function fakePage(options: Partial<PageData>): PageData {
  return { filePath: 'index.md', params: {}, ...options } as PageData
}

describe('data driven lastmod', () => {
  it('takes a plugin detail page time from its latest release', () => {
    const page = fakePage({
      filePath: 'plugins/[owner]/[repo].md',
      params: {
        plugin: { releases: [{ releaseDate: '2026-10-01T08:00:00Z' }] },
      },
    })
    expect(dataDrivenLastmod(page)).toBe(Date.parse('2026-10-01T08:00:00Z'))
  })

  it('falls back to the translator update time only without a changelog', () => {
    const params = { translator: { header: { lastUpdated: '2026-09-02T00:00:00Z' } } }
    const noGit = fakePage({ filePath: 'translators/[translatorID].md', params })
    expect(dataDrivenLastmod(noGit)).toBe(Date.parse('2026-09-02T00:00:00Z'))

    const withGit = fakePage({
      filePath: 'translators/[translatorID].md',
      params,
      git: { changelog: [{ time: Date.now() }] },
    } as Partial<PageData>)
    expect(dataDrivenLastmod(withGit)).toBeUndefined()
  })

  it('ignores ordinary pages so their own git time is used', () => {
    expect(dataDrivenLastmod(fakePage({ filePath: 'about.md' }))).toBeUndefined()
  })

  it('ignores malformed dates', () => {
    const page = fakePage({
      filePath: 'plugins/[owner]/[repo].md',
      params: { plugin: { releases: [{ releaseDate: '' }] } },
    })
    expect(dataDrivenLastmod(page)).toBeUndefined()
  })
})
