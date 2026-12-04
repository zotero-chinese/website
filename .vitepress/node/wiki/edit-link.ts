/** wiki 页面的源文件前缀（相对 srcDir） */
const WIKI_PREFIX = 'repos/wiki'

/** GitHub 上 wiki 仓库的编辑地址前缀 */
const WIKI_EDIT_PREFIX = 'https://github.com/zotero-chinese/wiki/edit/main/'

/**
 * wiki 页面在 GitHub 上的编辑链接。
 *
 * 传入的是 rewrites 之前的原始源文件路径（如 `repos/wiki/user-guide/quick-start.md`）；
 * 不是 wiki 页面时返回 `undefined`，由调用方回落到站点仓库。
 */
export function editLink(filePath: string): string | undefined {
  if (!filePath.startsWith(WIKI_PREFIX)) return undefined
  return `${WIKI_EDIT_PREFIX}${filePath.slice(WIKI_PREFIX.length + 1)}`
}
