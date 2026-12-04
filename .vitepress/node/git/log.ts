import { execFileSync } from 'node:child_process'
import type { GitSource } from './sources.ts'

export interface RawAuthor {
  name: string
  email: string
}

export interface RawCommit {
  hash: string
  /** Unix 时间戳（毫秒） */
  time: number
  message: string
  author: RawAuthor
  coAuthors: RawAuthor[]
  /** 该提交改动的文件，`renamedFrom` 为重命名前的路径 */
  changes: { path: string; renamedFrom?: string }[]
}

/**
 * 提交信息中的多人协作标记。
 *
 * @see https://docs.github.com/en/pull-requests/committing-changes-to-your-project/creating-and-editing-commits/creating-a-commit-with-multiple-authors
 */
const RE_CO_AUTHOR = /^ *Co-authored-by: ?([^<]*)<([^>]*)> */gim
const RE_ISSUE = /#(\d+)/g
const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/** 把提交信息转成可直接渲染的 HTML；来自他人仓库，先转义再插链接以避免注入 */
export function formatMessage(message: string, repoUrl: string): string {
  return message
    .replace(/[&<>"']/g, (ch) => ESCAPES[ch])
    .replace(RE_ISSUE, (matched, issue: string) => {
      return `<a href="${repoUrl}/issues/${issue}" target="_blank" rel="noreferrer">${matched}</a>`
    })
}

/** 从提交正文里拆出 `Co-authored-by` 的协作人 */
function parseCoAuthors(body: string): RawAuthor[] {
  return Array.from(body.matchAll(RE_CO_AUTHOR), ([, name, email]) => ({
    name: name.trim(),
    email: email.trim(),
  }))
}

/**
 * 一次 `git log` 读出某个子仓库的全部提交（可选限定路径）。
 *
 * 逐文件 `git log --follow` 在 wiki 需 3~4 秒、样式仓库需 130 秒，
 * 全量扫描后交给 `buildHistory()` 回溯重命名只需 0.2 秒与 1 秒。
 */
export function readCommits(source: GitSource, pathspec: string | undefined): RawCommit[] {
  const args = [
    // 缺省 core.quotepath 会把非 ASCII 路径转义成 `"\345\220..."`，
    // 与文件系统里读到的路径对不上
    '-c',
    'core.quotepath=false',
    'log',
    '-z',
    '--name-status',
    '-M',
    '--date=unix',
    '--format=%x1e%H%x1f%ad%x1f%an%x1f%ae%x1f%s%x1f%b',
  ]
  if (pathspec) args.push('--', pathspec)

  const stdout = execFileSync('git', args, {
    cwd: source.dir,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
    stdio: ['ignore', 'pipe', 'ignore'],
  })

  const commits: RawCommit[] = []

  // `\x1e` 分隔提交，`\0` 分隔字段与文件状态，避免提交信息中出现换行或空格时解析错位
  for (const block of stdout.split('\x1e')) {
    if (!block) continue

    const tokens = block.split('\0')
    const [hash, time, author = '', email = '', message = '', body = ''] = tokens[0].split('\x1f')
    if (!hash) continue

    const changes: RawCommit['changes'] = []
    for (let i = 1; i < tokens.length; i++) {
      // 首个状态前会带一个换行
      const status = tokens[i].replace(/^\n+/, '').trim()
      if (!status) continue

      if (status.startsWith('R') || status.startsWith('C')) {
        const from = tokens[++i]
        const to = tokens[++i]
        if (to) changes.push({ path: to, renamedFrom: status.startsWith('R') ? from : undefined })
      } else {
        const path = tokens[++i]
        if (path) changes.push({ path })
      }
    }

    commits.push({
      hash,
      time: Number.parseInt(time, 10) * 1000,
      message,
      author: { name: author, email },
      coAuthors: parseCoAuthors(body),
      changes,
    })
  }

  return commits
}
