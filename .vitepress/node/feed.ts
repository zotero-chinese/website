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
 * 数据源是 wiki 子模块的文档页：百科全书是本站更新最频繁的部分，
 * 但产物是站点级输出，因此放在 node 根而非 wiki 域内。
 */
export async function feed(config: SiteConfig) {
  const rss = new Feed({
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
  }).load()

  // 匹配时间
  posts.map((post) => {
    post.frontmatter.updated = updatedDates.find((v) => v.router === post.url)?.updated
    return post
  })

  posts.sort((a, b) => b.frontmatter.updated - a.frontmatter.updated)

  for (const { url, excerpt, frontmatter, src } of posts) {
    rss.addItem({
      title: frontmatter.title || getDefaultTitle(src!),
      id: `${siteUrl}${url}`,
      link: `${siteUrl}${url.replace('repos/wiki/', '')}`,
      description: excerpt || getTextSummary(src!),
      author: [
        {
          name: 'Zotero 中文社区',
        },
      ],
      date: frontmatter.updated || new Date(),
    })
  }

  writeFileSync(path.join(config.outDir, 'feed.xml'), rss.rss2())
  // 旧站点兼容性
  copyFileSync(path.join(config.outDir, 'feed.xml'), path.join(config.outDir, 'rss.rss'))
  console.log('🎉 RSS generated')
}
