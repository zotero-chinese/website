import type { SiteConfig } from 'vitepress'
import { copyFileSync, writeFileSync } from 'node:fs'
import { glob } from 'node:fs/promises'
import path from 'node:path'
import { Feed } from 'feed'
import { cacheAllGitTimestamps, createContentLoader, getGitTimestamp } from 'vitepress'
import { getDefaultTitle, getTextSummary } from './markdown/text.ts'

const siteUrl = 'https://zotero-chinese.com'

/**
 * 生成站点 RSS 订阅源（`feed.xml`）。
 *
 * 数据源是 wiki 子模块的文档页与社区博客：百科全书是本站更新最频繁的部分，
 * 但产物是站点级输出，因此放在 node 根而非 wiki 域内。
 */
export async function feed(config: SiteConfig) {
  const rss = new Feed({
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
    glob('src/repos/wiki/**/*.md', {
      exclude: [
        'README.md',
        '**/node_modules',
        'src/repos/wiki/README.md',
        'src/repos/wiki/index.md',
        'src/repos/wiki/AGENTS.md',
      ],
    }),
  )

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

  // 渲染 wiki 与社区博客 md
  const [wikiPosts, blogPosts] = await Promise.all([
    createContentLoader('repos/wiki/**/*.md', {
      includeSrc: true,
      excerpt: true,
    }).load(),
    createContentLoader('repos/blog/posts/!(_template|index).md', {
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
    const cleanUrl = post.url.replace('/repos/wiki/', '/')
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
    const date = post.frontmatter.date ? new Date(`${post.frontmatter.date} UTC+8`) : new Date()
    feedItems.push({
      title: post.frontmatter.title || getDefaultTitle(post.src!),
      link: `${siteUrl}${post.url}`,
      description: post.frontmatter.description || post.excerpt || getTextSummary(post.src!),
      authorName: Array.isArray(post.frontmatter.authors)
        ? post.frontmatter.authors.join(', ')
        : 'Zotero 中文社区',
      date,
    })
  }

  feedItems.sort((a, b) => b.date.getTime() - a.date.getTime())

  for (const item of feedItems) {
    rss.addItem({
      title: item.title,
      id: item.link,
      link: item.link,
      description: item.description,
      author: [{ name: item.authorName }],
      date: item.date,
    })
  }

  writeFileSync(path.join(config.outDir, 'feed.xml'), rss.rss2())
  // 旧站点兼容性
  copyFileSync(path.join(config.outDir, 'feed.xml'), path.join(config.outDir, 'rss.rss'))
  console.log('🎉 RSS generated')
}
