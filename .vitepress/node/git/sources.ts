/** 一个带 Git 历史的子仓库 */
export interface GitSource {
  /** 子模块目录，相对于仓库根目录 */
  dir: string
  /** 仓库地址，用于拼接提交、issue 与比较链接 */
  repoUrl: string
}

export const WIKI_SOURCE: GitSource = {
  dir: 'src/repos/wiki',
  repoUrl: 'https://github.com/zotero-chinese/wiki',
}

export const STYLES_SOURCE: GitSource = {
  dir: 'src/repos/styles',
  repoUrl: 'https://github.com/zotero-chinese/styles',
}

export const BLOG_SOURCE: GitSource = {
  dir: 'src/repos/blog',
  repoUrl: 'https://github.com/zotero-chinese/blog',
}

/** 站点自身仓库，只用于取更新时间 */
export const SITE_SOURCE: GitSource = {
  dir: '.',
  repoUrl: 'https://github.com/zotero-chinese/website',
}

/** 转换器历史不读本地仓库，只借用仓库地址拼接 issue 链接 */
export const TRANSLATORS_REPO_URL = 'https://github.com/l0o0/translators_CN'

/** 页面在 srcDir 下的路径前缀：仓库目录去掉 `src/` 前缀 */
function pagePrefix(source: GitSource): string {
  return `${source.dir.replace(/^src\//, '')}/`
}

export const WIKI_PAGE_PREFIX = pagePrefix(WIKI_SOURCE)
export const BLOG_PAGE_PREFIX = pagePrefix(BLOG_SOURCE)

/** 博客文章前缀：仓库根的 `index.md` 是列表页，不算文章 */
export const BLOG_POST_PREFIX = `${BLOG_PAGE_PREFIX}posts/`
