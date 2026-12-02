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
    description:
      'Zotero 中文社区提供 Zotero 中文使用手册、插件商店国内镜像、中文 CSL 参考文献样式、转换器与社区博客动态。',
    id: siteUrl,
    link: siteUrl,
    language: 'zh-CN',
    image: `${siteUrl}/logo.png`,
    favicon: `${siteUrl}/logo.png`,
    copyright: 'Copyright © 2018-present Zotero 中文社区及贡献者',
  })

  const paths = await Array.fromAsync(
    glob('src/wiki/**/*.md', {
      exclude: [
        'README.md',
        '**/node_modules',
        'src/wiki/README.md',
        'src/wiki/index.md',
        'src/wiki/AGENTS.md',
      ],
    }),
  )

  // 在 wiki 子模块内用单次 git 遍历预填充时间戳缓存
  await cacheAllGitTimestamps(path.resolve('src/wiki'), [':(glob)**/*.md'])

  // 获取每一条路径的 Git 时间
  const updatedDates = await Promise.all(
    paths.map(async (filePath) => {
      return {
        router: filePath.replace('src', '').replace('index.md', '').replace('.md', ''),
        updated: new Date(await getGitTimestamp(path.resolve(filePath).replaceAll('\\', '/'))),
      }
    }),
  )

  // 渲染 wiki 与社区博客 md
  const [wikiPosts, blogPosts] = await Promise.all([
    createContentLoader('wiki/**/*.md', {
      includeSrc: true,
      excerpt: true,
    }).load(),
    createContentLoader('blog/blog-repo/posts/!(_template|index).md', {
      includeSrc: true,
      excerpt: true,
    }).load(),
  ])

  const feedItems: Array<{
    title: string
    link: string
    description: string
    authorName: string
    date: Date
  }> = []

  for (const post of wikiPosts) {
    if (post.url.endsWith('/AGENTS')) continue
    const updated = updatedDates.find((v) => v.router === post.url)?.updated || new Date()
    const cleanUrl = post.url.replace('/wiki/', '/')
    feedItems.push({
      title: post.frontmatter.title || getDefaultTitle(post.src!),
      link: `${siteUrl}${cleanUrl}`,
      description: post.frontmatter.description || post.excerpt || getTextSummary(post.src!),
      authorName: 'Zotero 中文社区',
      date: updated,
    })
  }

  for (const post of blogPosts) {
    if (post.frontmatter.draft) continue
    const cleanUrl = post.url.replace('/blog-repo', '')
    const date = post.frontmatter.date ? new Date(`${post.frontmatter.date} UTC+8`) : new Date()
    feedItems.push({
      title: post.frontmatter.title || getDefaultTitle(post.src!),
      link: `${siteUrl}${cleanUrl}`,
      description: post.frontmatter.description || post.excerpt || getTextSummary(post.src!),
      authorName: Array.isArray(post.frontmatter.authors)
        ? post.frontmatter.authors.join(', ')
        : 'Zotero 中文社区',
      date,
    })
  }

  feedItems.sort((a, b) => b.date.getTime() - a.date.getTime())

  for (const item of feedItems) {
    feed.addItem({
      title: item.title,
      id: item.link,
      link: item.link,
      description: item.description,
      author: [{ name: item.authorName }],
      date: item.date,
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
