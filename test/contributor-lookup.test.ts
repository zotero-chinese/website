import { describe, expect, it } from 'vite-plus/test'
import { contributorByName, lookupContributor } from '../.vitepress/node/git/contributor-lookup.ts'

/**
 * 页面级 Git 贡献者归并依赖 community 子模块的名单，这里锁定几条关键约定：
 * 别名/邮箱别名归并到同一人、署名可作 GitHub 用户名、头像走站内 `/community/avatars`。
 */
describe('git contributor lookup', () => {
  it('merges a commit identity into the roster entry via alias and email alias', () => {
    // `Ali` 是「阿狸」的别名，noreply 邮箱给出 `Comte0825`
    expect(
      lookupContributor({ name: 'Ali', email: '1+Comte0825@users.noreply.github.com' }),
    ).toEqual({
      name: '阿狸',
      avatar: '/community/avatars/Comte0825.png',
      url: 'https://github.com/Comte0825',
    })

    // 邮箱别名（`emailAlias`）同样能把署名归并过去
    expect(lookupContributor({ name: '韩小土', email: 'redleafnew@163.com' }).name).toBe(
      'redleafnew',
    )
  })

  it('matches names loosely so differently spaced or cased names merge', () => {
    expect(contributorByName('Zeping Lee').name).toBe('zepinglee')
    expect(contributorByName('winding').name).toBe('windingwind')
  })

  it('treats a login-shaped commit name as the GitHub name when nothing else is known', () => {
    const contributor = lookupContributor({ name: 'SwitWu', email: 'switwu@example.com' })
    expect(contributor.url).toBe('https://github.com/SwitWu')
    expect(contributor.avatar).toBe('/community/avatars/SwitWu.png')
  })

  it('leaves unknown, non-login-shaped names without link or avatar', () => {
    expect(lookupContributor({ name: '作者 1', email: 'author@example.com' })).toEqual({
      name: '作者 1',
    })
  })
})
