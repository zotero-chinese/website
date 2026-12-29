import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, it } from 'vite-plus/test'
import { resolvePluginMirrors } from '../.vitepress/data/plugin-mirrors.ts'
import { transformPlugins, type RawPlugin } from '../.vitepress/data/plugin-source.ts'
import { writePluginRedirects } from '../.vitepress/node/plugin-redirects.ts'
import { buildPluginDownloadUrls } from '../.vitepress/theme/components/market-plugins/plugin-utils.ts'

const github = 'https://github.com/new/plugin/releases/download/v1/plugin.xpi'
function sample(): RawPlugin {
  return {
    repo: 'new/plugin',
    aliases: ['old/plugin'],
    name: 'Plugin',
    description: '',
    stars: 0,
    tags: [],
    recommended: false,
    releases: ['11', '10'].map((targetZoteroVersion) => ({
      targetZoteroVersion,
      id: 'plugin',
      tagName: 'v1',
      xpiVersion: '1',
      releaseDate: '2026-12-23',
      minZoteroVersion: '10',
      maxZoteroVersion: '11.*',
      xpiDownloadUrl: { github },
    })),
  }
}

it('checks each package once, falling back to the previous mirror without changing the original URL', async () => {
  const raw = sample()
  const requests: string[] = []
  await resolvePluginMirrors([raw], async (url) => {
    requests.push(url)
    return url.includes('/old/')
  })
  const [plugin] = transformPlugins([raw])
  const urls = buildPluginDownloadUrls(plugin.repo, plugin.releases[0])
  expect(requests).toEqual([
    'https://ftp.zotero-chinese.com/addons/new/plugin/v1/plugin.xpi',
    'https://ftp.zotero-chinese.com/addons/old/plugin/v1/plugin.xpi',
  ])
  expect(urls).toEqual({ community: requests[1], github })
})

it('keeps the original source when a new package has not reached the mirror', async () => {
  const raw = sample()
  delete raw.aliases
  for (const r of raw.releases) r.assetId = 42
  await resolvePluginMirrors([raw], async () => false)
  const [plugin] = transformPlugins([raw])
  expect(buildPluginDownloadUrls(plugin.repo, plugin.releases[0])).toEqual({ github })
})

it('retains the language, version query and download anchor on old plugin links', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'plugin-redirects-'))
  try {
    writePluginRedirects(dir, [sample()])
    for (const prefix of ['/plugins/', '/en/plugins/']) {
      const page = readFileSync(path.join(dir, prefix, 'old/plugin.html'), 'utf8')
      expect(page).toContain(
        `location.replace('${prefix}new/plugin' + location.search + location.hash)`,
      )
    }
  } finally {
    rmSync(dir, { recursive: true })
  }
})
