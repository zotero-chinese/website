import type { PageData } from 'vitepress'
import type { Translator } from '../market-translators/data/translators.data.ts'
import { pageGit } from './git.ts'

/** `transformPageData` 片段：把贡献者与更新日志写入 `page.git`，供页脚渲染 */
export function transformGitPageData(pageData: PageData): void {
  const git = pageGit(pageData)
  if (git) pageData.git = git

  // 转换器详情页的趋势数据已转成 `page.git` 的更新日志，原字段不必再下发
  const translator = pageData.params?.translator as Translator | undefined
  if (translator && git?.changelog) {
    const { trends: _omitted, ...rest } = translator
    pageData.params = { ...pageData.params, translator: rest }
  }
}
