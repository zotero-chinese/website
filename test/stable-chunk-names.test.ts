import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { PreRenderedChunk } from 'rolldown'
import type { ResolvedConfig } from 'vite'
import { describe, expect, it } from 'vite-plus/test'
import { STABLE_CHUNK_NAMES, StableChunkNames } from '../.vitepress/node/vite/stable-chunk-names.ts'

function fakeChunk(name: string): PreRenderedChunk {
  return { name } as PreRenderedChunk
}

describe('StableChunkNames', () => {
  it('removes hash only for the configured lazy entry chunks', () => {
    const plugin = StableChunkNames()
    const config = {
      build: {
        assetsDir: 'assets',
        rollupOptions: {
          output: {
            chunkFileNames: 'assets/chunks/[name].[hash].js',
          },
        },
      },
    } as unknown as ResolvedConfig

    const hook = plugin.configResolved
    const fn = typeof hook === 'function' ? hook : hook?.handler
    fn?.call({} as never, config)

    const output = config.build.rollupOptions.output as {
      chunkFileNames: (chunk: PreRenderedChunk) => string
    }

    for (const name of ['VPLocalSearchBox', 'Market', 'Giscus', 'Banner']) {
      expect(STABLE_CHUNK_NAMES.has(name)).toBe(true)
      expect(output.chunkFileNames(fakeChunk(name))).toBe('assets/chunks/[name].js')
    }

    expect(output.chunkFileNames(fakeChunk('theme'))).toBe('assets/chunks/[name].[hash].js')
    expect(output.chunkFileNames(fakeChunk('app'))).toBe('assets/chunks/[name].[hash].js')
  })

  it('delegates non-stable chunks to an existing function chunkFileNames and handles output arrays', () => {
    const plugin = StableChunkNames()
    const config = {
      build: {
        assetsDir: 'static',
        rollupOptions: {
          output: [
            {
              chunkFileNames: (chunk: PreRenderedChunk) => `custom/${chunk.name}.[hash].js`,
            },
          ],
        },
      },
    } as unknown as ResolvedConfig

    const hook = plugin.configResolved
    const fn = typeof hook === 'function' ? hook : hook?.handler
    fn?.call({} as never, config)

    const [output] = config.build.rollupOptions.output as {
      chunkFileNames: (chunk: PreRenderedChunk) => string
    }[]

    expect(output.chunkFileNames(fakeChunk('Banner'))).toBe('static/chunks/[name].js')
    expect(output.chunkFileNames(fakeChunk('PluginCharts'))).toBe('custom/PluginCharts.[hash].js')
  })

  it('configures immutable caching for hashed assets and no-cache for stable chunks in _headers', () => {
    const headers = readFileSync(resolve('src/public/_headers'), 'utf8')
    expect(headers).toContain('/assets/*')
    expect(headers).toContain('cache-control: max-age=31536000')
    expect(headers).toContain('cache-control: immutable')
    for (const name of ['VPLocalSearchBox', 'Market', 'Giscus', 'Banner']) {
      expect(headers).toContain(`/assets/chunks/${name}.js`)
    }
    expect(headers).toContain('cache-control: no-cache')
  })
})
