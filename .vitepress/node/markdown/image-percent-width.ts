import type { MarkdownRenderer } from 'vitepress'

/** markdown-it 的 token 类型未随 VitePress 暴露，这里只声明用到的字段 */
interface TokenLike {
  type: string
  children?: readonly TokenLike[] | null
  attrGet(name: string): string | null
  attrSet(name: string, value: string | null): void
}

const PERCENT_WIDTH_RE = /^\d+(?:\.\d+)?%$/

function movePercentWidthToStyle(image: TokenLike) {
  const width = image.attrGet('width')
  if (!width || !PERCENT_WIDTH_RE.test(width)) return

  const style = image.attrGet('style')
  image.attrSet('style', style ? `${style};width:${width}` : `width:${width}`)
  image.attrSet('width', null)
}

/**
 * 把图片的百分比宽度从 `width` 属性挪到 `style` 上。
 *
 * `{width=60%}` 经 attrs 插件渲染成 `width="60%"`，而 `width` 属性只接受像素值，
 * 浏览器会忽略它 —— 图片因此没有可供占位的固有尺寸，懒加载完成后页面高度跳变，
 * 从锚点进入的读者会被顶离目标标题。改成 `style="width:60%"` 后视觉不变，
 * `width` / `height` 属性交给 VitePress 的 `addImageDimensions` 填真实像素值。
 */
export function convertPercentWidthAttributes(tokens: readonly TokenLike[]) {
  for (const token of tokens) {
    if (token.type !== 'inline') continue

    for (const child of token.children ?? []) {
      if (child.type === 'image') movePercentWidthToStyle(child)
    }
  }
}

/**
 * 须在 VitePress 的 `imagePlugin` 读取尺寸之前生效，
 * 即在 core 链尾部（`inline` 解析、attrs 写属性之后）。
 */
export function percentImageWidthToStyle(md: MarkdownRenderer) {
  md.core.ruler.push('vp_percent_image_width_to_style', (state) => {
    convertPercentWidthAttributes(state.tokens)
  })
}
