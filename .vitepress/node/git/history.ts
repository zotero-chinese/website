import { globSync } from 'node:fs'
import { readCommits } from './log.ts'
import type { RawCommit } from './log.ts'
import { BLOG_SOURCE, SITE_SOURCE, STYLES_SOURCE, WIKI_SOURCE } from './sources.ts'
import type { GitSource } from './sources.ts'

/**
 * 建立「文件 → 提交列表」索引。
 *
 * 由新到旧遍历，遇到重命名就把归属还给旧路径，于是改名前的历史也计入该文件。
 */
function buildHistory(
  source: GitSource,
  files: string[],
  pathspec: string | undefined,
): Map<string, RawCommit[]> {
  const index = new Map<string, RawCommit[]>(files.map((file) => [file, []]))

  let commits: RawCommit[]
  try {
    commits = readCommits(source, pathspec)
  } catch (error) {
    console.warn(`[git] 读取 ${source.dir} 的提交记录失败，将跳过其中的 Git 信息：${error}`)
    return index
  }

  // 当前路径 → 索引里的键（两者相同，重命名回溯时改的是这张表）
  const owner = new Map(files.map((file) => [file, file]))

  for (const commit of commits) {
    for (const { path } of commit.changes) {
      const file = owner.get(path)
      if (file) index.get(file)!.push(commit)
    }

    // 重命名发生在此提交，往前追溯时该文件用的是旧路径
    for (const { path, renamedFrom } of commit.changes) {
      if (!renamedFrom) continue
      const file = owner.get(path)
      if (!file) continue
      owner.delete(path)
      owner.set(renamedFrom, file)
    }
  }

  return index
}

/** 把 `globSync` 得到的绝对路径转成相对子仓库根的路径 */
function relative(file: string, source: GitSource): string {
  return file.slice(source.dir.length + 1).replaceAll('\\', '/')
}

const histories = new Map<string, Map<string, RawCommit[]>>()

/** 按仓库取「文件 → 提交列表」索引，一次 `git log` 建立后复用 */
function getHistory(source: GitSource, pattern: string, pathspec?: string) {
  let history = histories.get(source.dir)
  if (!history) {
    const files = globSync(`${source.dir}/${pattern}`).map((file) => relative(file, source))
    history = buildHistory(source, files, pathspec)
    histories.set(source.dir, history)
  }
  return history
}

export function getWikiHistory(): Map<string, RawCommit[]> {
  return getHistory(WIKI_SOURCE, '**/*.md')
}

export function getBlogHistory(): Map<string, RawCommit[]> {
  return getHistory(BLOG_SOURCE, '**/*.md')
}

export function getStylesHistory(): Map<string, RawCommit[]> {
  return getHistory(STYLES_SOURCE, 'src/**/*.csl', '*.csl')
}

/**
 * 站点自身仓库的「文件 → 最近提交时间」。
 *
 * 只覆盖首页、`about`、市场列表这类主仓库页面；主仓库仅 385 个提交，
 * 一次全量 `git log` 耗时约 0.1 秒，远低于逐文件 spawn。
 */
let siteTimestamps: Map<string, number> | undefined

function getSiteTimestamps(): Map<string, number> {
  if (siteTimestamps) return siteTimestamps

  const timestamps = new Map<string, number>()
  siteTimestamps = timestamps

  let commits: RawCommit[]
  try {
    // 只看 `src` 下的内容，`.vitepress` 与脚本的改动不该刷新页面的更新时间。
    // 必须加 `:(glob)`：默认 pathspec 下 `**` 等同 `*`，`src/**/*.md` 会漏掉
    // `src/index.md`、`src/about.md` 这类一级文件。
    commits = readCommits(SITE_SOURCE, ':(glob)src/**/*.md')
  } catch (error) {
    console.warn(`[git] 读取站点自身仓库的提交记录失败，将跳过其更新时间：${error}`)
    return timestamps
  }

  // 提交按新→旧排列，首次遇到即为该文件的最近一次提交
  for (const commit of commits) {
    for (const { path: file } of commit.changes) {
      if (!timestamps.has(file)) timestamps.set(file, commit.time)
    }
  }

  return timestamps
}

/** 主仓库页面的最近提交时间（毫秒），`filePath` 相对 srcDir */
export function getSitePageTimestamp(filePath: string): number | undefined {
  return getSiteTimestamps().get(`src/${filePath}`)
}
