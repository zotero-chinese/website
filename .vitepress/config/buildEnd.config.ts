import type { SiteConfig } from 'vitepress'
import { copyFileSync, writeFileSync } from 'node:fs'
import { glob } from 'node:fs/promises'
import path from 'node:path'
import { Feed } from 'feed'
import { cacheAllGitTimestamps, createContentLoader, getGitTimestamp } from 'vitepress'
import { getDefaultTitle, getTextSummary } from '../utils/markdown.ts'
import { applySitemapLastmod } from '../utils/git-timestamps.ts'

const siteUrl = 'https://zotero-chinese.com'

export async function buildEnd(config: SiteConfig) {
  const feed = new Feed({
    title: 'Zotero 中文社区',
    description: 'Zotero 中文维护小组',
    id: siteUrl,
    link: siteUrl,
    language: 'zh',
    image: 'https://zotero-chinese/logo.png',
    favicon: 'https://zotero-chinese.com/logo.png',
    copyright: 'Copyright © 2018-present Zotero 中文社区及贡献者',
  })

  const paths = await Array.fromAsync(
    glob('src/repos/wiki/**/*.md', {
      exclude: [
        'README.md',
        '**/node_modules',
        'src/repos/wiki/README.md',
        'src/repos/wiki/index.md',
      ],
    }),
  )

  // console.log(paths)

  // 在 wiki 子模块内用单次 git 遍历预填充时间戳缓存
  await cacheAllGitTimestamps(path.resolve('src/repos/wiki'), [':(glob)**/*.md'])

  // 获取每一条路径的 Git 时间
  const updatedDates = await Promise.all(
    paths.map(async (filePath) => {
      return {
        router: filePath.replace('src', '').replace('index.md', '').replace('.md', ''),
        updated: new Date(await getGitTimestamp(path.resolve(filePath).replaceAll('\\', '/'))),
      }
    }),
  )

  // 渲染 md
  const posts = await createContentLoader('repos/wiki/**/*.md', {
    includeSrc: true,
    excerpt: true,
    // render: true,
  }).load()

  // 匹配时间
  posts.map((post) => {
    post.frontmatter.updated = updatedDates.find((v) => v.router === post.url)?.updated
    return post
  })

  posts.sort((a, b) => b.frontmatter.updated - a.frontmatter.updated)

  for (const { url, excerpt, frontmatter, src } of posts) {
    feed.addItem({
      title: frontmatter.title || getDefaultTitle(src!),
      id: `${siteUrl}${url}`,
      link: `${siteUrl}${url.replace('repos/wiki/', '')}`,
      description: excerpt || getTextSummary(src!),
      // content: html,
      author: [
        {
          name: 'Zotero 中文社区',
        },
      ],
      date: frontmatter.updated || new Date(),
    })
  }

  writeFileSync(path.join(config.outDir, 'feed.xml'), feed.rss2())
  // 旧站点兼容性
  copyFileSync(path.join(config.outDir, 'feed.xml'), path.join(config.outDir, 'rss.rss'))
  console.log('🎉 RSS generated')

  // sitemap 的 lastmod：让搜索引擎（以及 seo-push 的增量筛选）能判断页面新旧。
  // 必须在 RSS 之后，因为上面已经用同一套 git 缓存预热过 wiki 子模块。
  const lastmodCount = await applySitemapLastmod(config, cacheAllGitTimestamps, getGitTimestamp)
  console.log(`🎉 sitemap lastmod: ${lastmodCount} 条`)
}
