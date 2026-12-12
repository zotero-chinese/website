import { readdirSync } from 'node:fs'
import type { ContributorInfo } from './contributors.ts'
import { contributorInfos } from './contributors.ts'
import type { GitContributor } from '../../shared/git-types.ts'
import type { RawAuthor } from './log.ts'

/** community 子模块里按 GitHub 用户名保存的头像，由 CommunityAssets 发布到该前缀下 */
const AVATAR_PUBLIC_PREFIX = '/community/avatars/'
const AVATAR_SOURCE_DIR = 'src/repos/community/generated/avatars'

/**
 * 实际存在的头像文件，键为小写 GitHub 用户名。
 *
 * 头像文件名是下载时的用户名，大小写不一定与提交署名一致，故按小写索引；
 * 子模块未初始化时没有头像可用，全部退回首字母。
 */
const avatarFiles = (() => {
  const map = new Map<string, string>()
  try {
    for (const file of readdirSync(AVATAR_SOURCE_DIR)) {
      if (file.endsWith('.png')) map.set(file.slice(0, -4).toLowerCase(), file)
    }
  } catch {
    // 子模块缺失时静默跳过：头像只是锦上添花，不应阻断构建
  }
  return map
})()

/** GitHub 用户名只能是字母、数字与连字符 */
const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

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
 * 头像：优先用 community 里保存的文件（由 CommunityAssets 发布，站内自托管）。
 *
 * community 尚未归档的人回退到 GitHub 头像，组件加载失败时会退回首字母。
 * 名单里显式指定的 `avatar` 优先，它可以是相对 `generated/` 的路径或完整链接。
 */
function avatarOf(info: ContributorInfo | undefined, github: string | undefined) {
  if (info?.avatar) {
    return /^https?:/i.test(info.avatar) ? info.avatar : `${AVATAR_PUBLIC_PREFIX}${info.avatar}`
  }
  const file = github && avatarFiles.get(github.toLowerCase())
  if (file) return `${AVATAR_PUBLIC_PREFIX}${file}`
  return github ? `https://github.com/${github}.png` : undefined
}

/**
 * 结论性的 GitHub 用户名。
 *
 * 名单里的 `github` 最可靠，其次是 noreply 邮箱里的用户名；两者都没有时，
 * 按约定把署名本身当作 GitHub 用户名（文档页常有人只写署名、不写用户名），
 * 但只对形如用户名的署名生效，避免给「作者 1」之类生成不存在的链接。
 */
function githubOf(name: string, info: ContributorInfo | undefined, noreply: string | undefined) {
  if (info?.github) return info.github
  if (noreply) return noreply
  const candidate = name.trim()
  return GITHUB_LOGIN.test(candidate) ? candidate : undefined
}

/** 按名单里的名字生成一个贡献者 */
function buildContributor(
  name: string,
  info: ContributorInfo | undefined,
  github: string | undefined,
): GitContributor {
  return {
    name: info?.name || name,
    avatar: avatarOf(info, github),
    url: info?.links?.[0] || (github ? `https://github.com/${github}` : undefined),
  }
}

/**
 * 按名单里的名字生成一个贡献者。
 *
 * 只用于「名单里本来就写了一串名字」的场合（frontmatter 署名、样式 metadata、
 * 转换器 `creator` 字段），这些名字没有邮箱可供匹配。
 */
export function contributorByName(name: string): GitContributor {
  const info = findContributorInfo(name, undefined, undefined)
  return buildContributor(name, info, githubOf(name, info, undefined))
}

/** 把 Git 提交中的身份映射为页面上的贡献者 */
function resolveContributor(author: RawAuthor): GitContributor {
  const noreply = noreplyUsername(author.email)
  const info = findContributorInfo(author.name, noreply, author.email)
  const contributor = buildContributor(author.name, info, githubOf(author.name, info, noreply))
  // 署名可任意填写；没有名单可依时用 noreply 邮箱里的用户名，同一人的多种署名才能合并
  if (!info && noreply) contributor.name = noreply
  return contributor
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
