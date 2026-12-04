import type { Translator } from '../market-translators/data/translators.data.ts'
import { contributorByName, normalizeName } from './contributor-lookup.ts'
import type { GitContributor, GitPageData } from './git-types.ts'
import { formatMessage } from './log.ts'
import { TRANSLATORS_REPO_URL } from './sources.ts'

/** 拆出 `header.creator` 里的署名，末项常是 `and contributors` */
function parseCreators(creator: string | undefined): string[] {
  return (creator ?? '')
    .split(',')
    .map((part) => part.replace(/<[^>]*>/g, '').trim())
    .filter((name) => name && !/^(and\s+)?contributors$|^with$/i.test(name))
}

/**
 * 转换器详情页的 Git 信息，全部取自 `dashboard.json`，历史没有 hash。
 *
 * 贡献者来自 `header.creator` 与历史记录里的作者；更新日志来自 `trends`。
 */
export function translatorGitData(translator: Translator): GitPageData | undefined {
  const trends = translator.trends ?? []
  const names = [...parseCreators(translator.header.creator), ...trends.map(({ author }) => author)]

  // 先署名后提交人，去重避免同一人占两行
  const contributors = new Map<string, GitContributor>()
  for (const name of names) {
    const contributor = contributorByName(name)
    const key = normalizeName(contributor.name)
    if (!contributors.has(key)) contributors.set(key, contributor)
  }

  const changelog = [...trends]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .map(({ author, date, message }) => ({
      time: Date.parse(date),
      message: formatMessage(message, TRANSLATORS_REPO_URL),
      author: contributorByName(author),
    }))

  if (!contributors.size && !changelog.length) return undefined

  const git: GitPageData = {}
  if (contributors.size) git.contributors = [...contributors.values()]
  if (changelog.length) git.changelog = changelog
  return git
}
