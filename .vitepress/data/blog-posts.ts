import { createContentLoader } from 'vitepress'

/** 博文 Markdown 的位置，相对 VitePress 的 `srcDir` */
const BLOG_POSTS_GLOB = 'repos/blog/posts/!(_template|index).md'

/** 一天的毫秒数 */
export const DAY_MS = 24 * 60 * 60 * 1000

export interface BlogPost {
  title: string
  url: string
  date: {
    /** 发布当天 0 点（UTC+8）的毫秒时间戳，用于排序与按天比较 */
    time: number
    /** 展示用的中文日期 */
    string: string
  }
}

/**
 * 解析源文件里的日期。博客与公告的日期都只写到天（`2026-1-24`、`2026-01-24`），
 * 不带时区，V8 会按 UTC 解析；这里统一显式按东八区解释，与作者的写作意图一致。
 */
export function parseSourceDate(raw: string): Date {
  return new Date(`${raw} UTC+8`)
}

export const blogPostsLoader = createContentLoader(BLOG_POSTS_GLOB, {
  transform(raw): BlogPost[] {
    return raw
      .filter(({ frontmatter }) => !frontmatter.draft)
      .map(({ url, frontmatter }) => ({
        title: frontmatter.title,
        url: url.replace('/repos', ''),
        date: formatDate(frontmatter.date),
      }))
      .sort((a, b) => b.date.time - a.date.time)
  },
})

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
