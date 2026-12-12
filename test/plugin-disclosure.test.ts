import { expect, it } from 'vite-plus/test'
import { toPluginSummary, transformPlugins } from '../.vitepress/data/plugin-source.ts'
import type { PluginDisclosure } from '../.vitepress/shared/plugin-types.ts'

it('preserves submitted disclosures in card data and leaves undeclared plugins unlabeled', () => {
  const plugin = {
    repo: 'author/plugin',
    name: 'Example',
    description: '',
    stars: 0,
    tags: [],
    releases: [],
    recommended: false,
  }
  const disclosure: PluginDisclosure = {
    pricing: ['freemium', 'subscription'],
    openSource: 'partial',
    pricingNotes: 'Extra storage requires a subscription.',
  }
  const [declared, legacy] = transformPlugins([{ ...plugin, disclosure }, plugin]).map(
    toPluginSummary,
  )
  expect(declared.disclosure).toEqual(disclosure)
  expect(legacy.disclosure).toBeUndefined()
})
