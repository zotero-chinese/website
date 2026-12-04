import type { PageData } from 'vitepress'
import type { GitContributor, GitPageData } from './git-types.ts'
import type { Translator } from '../market-translators/data/translators.data.ts'
import {
  getBlogHistory,
  getSitePageTimestamp,
  getStylesHistory,
  getWikiHistory,
} from './history.ts'
import type { RawCommit } from './log.ts'
import { pageGitData, styleContributors, styleGitData } from './page-git.ts'
import {
  BLOG_PAGE_PREFIX,
  BLOG_SOURCE,
  STYLES_SOURCE,
  WIKI_PAGE_PREFIX,
  WIKI_SOURCE,
} from './sources.ts'
import { translatorGitData } from './translator-git.ts'

/** 把前后端共用的作者类型重新导出，供页面索引与订阅源引用 */
export type { GitContributor }

/** CSL 样式详情页注入的 frontmatter，见 node/market-styles/vite/md-transform.ts */
interface StyleMetadata {
  dir?: string
  file?: string
  author?: { name?: string }[]
  contributor?: { name?: string }[]
}

/** 博客写在 `authors`，部分旧页面用单数 `author` */
function declaredAuthors(page: PageData): string[] {
  const raw = page.frontmatter?.authors ?? page.frontmatter?.author
  if (raw == null) return []
  return (Array.isArray(raw) ? raw : [raw]).map((name) => String(name).trim()).filter(Boolean)
}

/** 更新日志来自 CSL 文件自身的提交记录，贡献者另取 metadata 里的署名 */
function stylePageGit(style: StyleMetadata): GitPageData | undefined {
  const path = style.dir && style.file ? `src/${style.dir}/${style.file}` : undefined
  const commits = path ? getStylesHistory().get(path) : undefined

  const git = commits?.length ? styleGitData(commits, STYLES_SOURCE.repoUrl) : {}
  const declared = [...(style.author ?? []), ...(style.contributor ?? [])]
    .map((item) => item.name?.trim())
    .filter((name): name is string => Boolean(name))
  const contributors = styleContributors(declared, commits)
  if (contributors.length) git.contributors = contributors

  if (!git.changelog?.length && !git.contributors?.length) return undefined
  return git
}

function contentPageGit(
  page: PageData,
  prefix: string,
  history: Map<string, RawCommit[]>,
  repoUrl: string,
): GitPageData | undefined {
  const commits = page.filePath ? history.get(page.filePath.slice(prefix.length)) : undefined
  if (!commits?.length) return undefined
  return pageGitData(commits, repoUrl, declaredAuthors(page))
}

/**
 * 页面要展示的 Git 信息。
 *
 * 首页、`about`、市场列表等页面没有对应的内容仓库，返回 `undefined`。
 */
export function pageGit(page: PageData): GitPageData | undefined {
  const style = page.frontmatter?.styleData as StyleMetadata | undefined
  if (style) return stylePageGit(style)

  if (page.filePath?.startsWith(WIKI_PAGE_PREFIX)) {
    return contentPageGit(page, WIKI_PAGE_PREFIX, getWikiHistory(), WIKI_SOURCE.repoUrl)
  }

  if (page.filePath?.startsWith(BLOG_PAGE_PREFIX)) {
    return contentPageGit(page, BLOG_PAGE_PREFIX, getBlogHistory(), BLOG_SOURCE.repoUrl)
  }

  const translator = page.params?.translator as Translator | undefined
  if (translator?.header) return translatorGitData(translator)
}

/** 没有 Git 信息的页面（首页、`about`、市场列表等）的最近提交时间，毫秒 */
export function sitePageTimestamp(page: PageData): number | undefined {
  return page.filePath ? getSitePageTimestamp(page.filePath) : undefined
}
