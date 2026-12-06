import type { Contributor } from '../../../src/repos/community/src/contributors.ts'
import { wikiContributors } from '../../../src/repos/community/src/contributors.ts'

/**
 * 贡献者信息
 *
 * 直接复用 community 子模块的名单类型与数据：
 * `name` 为展示名称，`github` 用于生成主页与头像，`alias` 用于合并同一人的多个署名。
 * 需要新增或修正贡献者时，请修改 `src/repos/community/src/contributors.ts`。
 */
export type ContributorInfo = Contributor

export const contributorInfos: ContributorInfo[] = wikiContributors
