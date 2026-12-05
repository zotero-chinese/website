import type { ContributorInfo } from './contributors.ts'
import { contributorInfos } from './contributors.ts'
import type { GitContributor } from '../../shared/git-types.ts'
import type { RawAuthor } from './log.ts'

/**
 * 去掉大小写、空格与常见分隔符，用于宽松比较姓名。
 *
 * 传入值可能缺失（子模块数据版本与预期不一致时），此时返回空串。
 */
export function normalizeName(name: string | undefined): string {
  return (name ?? '').toLowerCase().replace(/[\s._-]+/g, '')
}

/** 提交机器人（GitHub Actions 等）不算贡献者 */
export function isBot({ name, email }: RawAuthor): boolean {
  return /\[bot\]/i.test(name) || /\[bot\]/i.test(email)
}

/** 从 GitHub noreply 邮箱中取出用户名 */
function noreplyUsername(email: string): string | undefined {
  const suffix = '@users.noreply.github.com'
  if (!email.endsWith(suffix)) return undefined
  return email.slice(0, -suffix.length).split('+')[1]
}

function findContributorInfo(
  name: string,
  githubFromEmail: string | undefined,
  email: string | undefined,
): ContributorInfo | undefined {
  const exact = contributorInfos.find((info) => {
    const alias = info.alias ?? []
    if (info.name === name || info.github === name) return true
    if (alias.includes(name)) return true
    if (
      githubFromEmail &&
      (info.name === githubFromEmail ||
        info.github === githubFromEmail ||
        alias.includes(githubFromEmail))
    ) {
      return true
    }
    if (email && info.emailAlias?.includes(email)) return true
    return false
  })
  if (exact) return exact

  // 宽松匹配：Git 提交里的署名与名单写法常有差异（如 `Zeping Lee` 与 `zepinglee`）
  const target = normalizeName(name)
  const loose = contributorInfos.find((info) => {
    return [info.name, info.github, ...(info.alias ?? [])].some(
      (candidate) => normalizeName(candidate) === target,
    )
  })
  if (loose) return loose

  if (!githubFromEmail) return undefined
  const targetGithub = normalizeName(githubFromEmail)
  return contributorInfos.find((info) => normalizeName(info.github) === targetGithub)
}

/**
 * 按名单里的名字生成一个贡献者。
 *
 * 只用于「名单里本来就写了一串名字」的场合（frontmatter 署名、样式 metadata、
 * 转换器 `creator` 字段），这些名字没有邮箱可供匹配。
 */
export function contributorByName(name: string): GitContributor {
  const info = findContributorInfo(name, undefined, undefined)
  const github = info?.github

  return {
    name: info?.name || name,
    avatar: info?.avatar || (github ? `https://github.com/${github}.png` : undefined),
    url: info?.links?.[0] || (github ? `https://github.com/${github}` : undefined),
  }
}

/** 把 Git 提交中的身份映射为页面上的贡献者 */
function resolveContributor(author: RawAuthor): GitContributor {
  const noreply = noreplyUsername(author.email)
  const info = findContributorInfo(author.name, noreply, author.email)
  const github = info?.github || noreply

  return {
    name: info?.name || noreply || author.name,
    avatar: info?.avatar || (github ? `https://github.com/${github}.png` : undefined),
    url: info?.links?.[0] || (github ? `https://github.com/${github}` : undefined),
  }
}

const cache = new Map<string, GitContributor>()

/** 同一身份在多个页面上重复出现，映射一次即可 */
export function lookupContributor(author: RawAuthor): GitContributor {
  const key = `${author.name}\0${author.email}`
  let contributor = cache.get(key)
  if (!contributor) {
    contributor = resolveContributor(author)
    cache.set(key, contributor)
  }
  return contributor
}
