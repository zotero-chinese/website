import { describe, expect, it } from 'vite-plus/test'
import { createSearchIndexRuntimeModule } from '../.vitepress/node/vite/search-index-data.ts'

describe('search index runtime module', () => {
  it('maps locales to stable JSON files and fetches them with revalidation', () => {
    const code = createSearchIndexRuntimeModule(['root', 'en'])
    expect(code).toContain('"root": () => load("site-data/search-index-root.json")')
    expect(code).toContain('"en": () => load("site-data/search-index-en.json")')
    expect(code).toContain('fetch(import.meta.env.BASE_URL + path, { cache: "no-cache" })')
  })

  it('does not embed search index content in the runtime module', () => {
    const code = createSearchIndexRuntimeModule(['root'])
    expect(code).not.toContain('documentCount')
    expect(code).not.toContain('add-attachments')
  })
})
