import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { BlogPost } from '../shared/site-data.ts'

/** 一天的毫秒数 */
export const DAY_MS = 24 * 60 * 60 * 1000

/**
 * 解析源文件里的日期。博客与公告的日期都只写到天（`2026-1-24`、`2026-01-24`），
 * 不带时区，V8 会按 UTC 解析；这里统一显式按东八区解释，与作者的写作意图一致。
 */
export function parseSourceDate(raw: string): Date {
  return new Date(`${raw} UTC+8`)
}

function formatDate(raw: string): BlogPost['date'] {
  const date = parseSourceDate(raw)
  return {
    time: date.getTime(),
    string: date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  }
}

function parseFrontmatter(content: string): Record<string, string> {
  const fm = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!fm) return {}

  const result: Record<string, string> = {}
  for (const line of fm[1].split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!match) continue
    let value = match[2].trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    } else {
      value = value.replace(/\s+#.*$/, '').trim()
    }
    result[match[1]] = value
  }
  return result
}

/** 在构建期读取博客 Markdown，生成按发布时间倒序的文章列表 */
export function loadBlogPosts(): BlogPost[] {
  return globSync('src/repos/blog/posts/*.md')
    .filter((file) => !/[/\\](_template|index)\.md$/.test(file))
    .map((file) => {
      const frontmatter = parseFrontmatter(readFileSync(file, 'utf8'))
      if (frontmatter.draft === 'true') return undefined
      const slug = path.basename(file, '.md')
      return {
        title: frontmatter.title,
        url: `/blog/posts/${slug}`,
        date: formatDate(frontmatter.date),
      } satisfies BlogPost
    })
    .filter((post): post is BlogPost => post !== undefined)
    .sort((a, b) => b.date.time - a.date.time)
}
