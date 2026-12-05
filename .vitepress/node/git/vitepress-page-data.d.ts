import type { GitPageData } from '../../shared/git-types.ts'

declare module 'vitepress' {
  interface PageData {
    /** 页面要展示的贡献者与更新日志，由 `node/git/index.ts` 在构建期注入 */
    git?: GitPageData
  }
}
