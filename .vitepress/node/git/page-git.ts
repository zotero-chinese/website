import type { GitCommit, GitContributor, GitPageData } from '../../shared/git-types.ts'
import { contributorByName, isBot, lookupContributor, normalizeName } from './contributor-lookup.ts'
import type { RawCommit } from './log.ts'
import { formatMessage } from './log.ts'

/** 每页最多列出的「最近提交」条数，wiki 与样式页共用，另加一条最早的提交 */
const MAX_CHANGELOG = 20

/**
 * 一次改动超过该数量样式文件的提交视为仓库级统一调整，统计贡献者时剔除：
 * 不过滤时 Northword 会出现在 193/357 个样式页上。
 */
const MASS_EDIT_THRESHOLD = 20

/** 署名在前、提交人在后按提交次数降序补全，按归一化姓名去重 */
function mergeAuthors(declared: string[], commits: RawCommit[]): GitContributor[] {
  const merged = new Map<string, GitContributor>()

  const add = (contributor: GitContributor) => {
    const key = normalizeName(contributor.name)
    if (!merged.has(key)) merged.set(key, contributor)
  }

  for (const name of declared) add(contributorByName(name))

  const counts = countAuthors(commits)
  for (const { contributor } of counts) add(contributor)

  return [...merged.values()]
}

/** 统计提交人，按提交次数降序返回；`filter` 用于剔除不该计入的提交 */
function countAuthors(
  commits: RawCommit[],
  filter?: (commit: RawCommit) => boolean,
): { contributor: GitContributor; count: number }[] {
  const counts = new Map<string, { contributor: GitContributor; count: number }>()

  for (const commit of commits) {
    if (filter && !filter(commit)) continue
    for (const author of [commit.author, ...commit.coAuthors]) {
      if (isBot(author)) continue
      const contributor = lookupContributor(author)
      const key = normalizeName(contributor.name)
      const entry = counts.get(key)
      if (entry) entry.count++
      else counts.set(key, { contributor, count: 1 })
    }
  }

  return [...counts.values()].sort((a, b) => b.count - a.count)
}

/** 把一条原始提交转成页面组件可直接渲染的结构 */
function toGitCommit(commit: RawCommit, repoUrl: string): GitCommit {
  const coAuthors = commit.coAuthors.filter((author) => !isBot(author)).map(lookupContributor)
  return {
    hash: commit.hash,
    time: commit.time,
    message: formatMessage(commit.message, repoUrl),
    author: lookupContributor(commit.author),
    coAuthors: coAuthors.length ? coAuthors : undefined,
    commitUrl: `${repoUrl}/commit/${commit.hash}`,
  }
}

/**
 * 取出「最近 limit 条 + 最初一条」。
 *
 * 最初的提交（样式创建、文档新建）最先被挤掉，而它恰是读者最想确认的来源。
 */
function selectCommits(commits: RawCommit[], limit: number) {
  const recent = commits.slice(0, limit)
  const initial = commits.at(-1)
  if (!initial || recent.includes(initial)) {
    return { recent, initial: undefined, omitted: [] as RawCommit[] }
  }
  return { recent, initial, omitted: commits.slice(limit, -1) }
}

/** 把一串提交转成「最近若干条 + 最早一条」的更新日志 */
function buildChangelog(
  commits: RawCommit[],
  repoUrl: string,
): Pick<GitPageData, 'changelog' | 'changelogInitial' | 'changelogOmitted'> {
  const { recent, initial, omitted } = selectCommits(commits, MAX_CHANGELOG)
  const changelog = recent.map((commit) => toGitCommit(commit, repoUrl))
  if (initial) changelog.push(toGitCommit(initial, repoUrl))

  return {
    changelog,
    // 列表末尾追加了最早一条提交，组件据此在其上方插入省略说明
    changelogInitial: initial?.hash,
    changelogOmitted: omitted.length || undefined,
  }
}

/** wiki 与博客页的 Git 信息；`declared` 为 frontmatter 里声明的作者 */
export function pageGitData(
  commits: RawCommit[],
  repoUrl: string,
  declared: string[],
): GitPageData {
  return {
    contributors: mergeAuthors(declared, commits),
    ...buildChangelog(commits, repoUrl),
  }
}

/**
 * 样式页的 Git 信息，更新日志取自 CSL 文件自身的提交记录。
 *
 * 样式仓库 74.5% 的提交是「一次改上百个样式」的批量调整，只留最近若干条尤其必要。
 */
export function styleGitData(commits: RawCommit[], repoUrl: string): GitPageData {
  return buildChangelog(commits, repoUrl)
}

/**
 * 样式页的贡献者 = metadata 署名 + 实际提交过该 CSL 文件的人。
 *
 * metadata 可能包含并未提交过代码的人，提交人一侧则能补全 metadata 遗漏的参与者。
 */
export function styleContributors(
  declared: string[],
  commits: RawCommit[] | undefined,
): GitContributor[] {
  const merged = new Map<string, GitContributor>()

  const add = (contributor: GitContributor) => {
    const key = normalizeName(contributor.name)
    if (!merged.has(key)) merged.set(key, contributor)
  }

  // 先放署名，保证它们排在前面
  for (const name of declared) add(contributorByName(name))

  const counts = countAuthors(
    commits ?? [],
    (commit) => commit.changes.length <= MASS_EDIT_THRESHOLD,
  )
  for (const { contributor } of counts) add(contributor)

  return [...merged.values()]
}
