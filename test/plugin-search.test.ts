import { describe, expect, it } from 'vite-plus/test'
import { searchPlugins } from '../.vitepress/theme/composables/pluginSearch.ts'
import type { PluginInfo } from '../.vitepress/node/market-plugins/data/plugin-data.ts'

const jasminum: PluginInfo = {
  repo: 'l0o0/jasminum',
  name: 'Jasminum',
  description: 'Retrieve CNKI metadata',
  author: { name: 'l0o0', url: '', avatar: '' },
  releases: [],
  lastUpdated: '',
  stars: 0,
  tags: ['metadata'],
  recommended: false,
}

describe('plugin search', () => {
  it('finds upstream plugins by their Chinese wiki titles', () => {
    const other = { ...jasminum, repo: 'l0o0/tara', name: 'Tara' }
    const docs = [
      { repo: jasminum.repo, title: '茉莉花', url: '/user-guide/plugins/jasminum' },
      { repo: other.repo, title: '蒲公英', url: '/user-guide/plugins/tara' },
    ]
    expect(searchPlugins([jasminum, other], '茉莉花', docs)).toEqual([jasminum])
  })

  it('accepts trimmed mixed-case words across name, repository and author', () => {
    expect(searchPlugins([jasminum], '  JASMINUM   l0o0  ', [])).toEqual([jasminum])
    expect(searchPlugins([jasminum], 'Jasminum missing', [])).toEqual([])
    expect(searchPlugins([jasminum], '   ', [])).toEqual([jasminum])
  })

  it('augments rather than replaces the original searchable text', () => {
    const curated = {
      ...jasminum,
      nameZh: '茉莉花',
      summaryZh: '检索中文文献元数据',
      keywords: ['知网'],
    }
    for (const query of ['茉莉花', '中文文献', '知网 CNKI', 'Jasminum']) {
      expect(searchPlugins([curated], query, [])).toEqual([curated])
    }
  })
})
