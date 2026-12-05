import { describe, expect, it } from 'vite-plus/test'
import { convertPercentWidthAttributes } from '../.vitepress/node/markdown/image-percent-width.ts'
import { decodeHashId } from '../.vitepress/theme/composables/useAnchorScrollStabilizer.ts'

/** 构造一个带属性表的 image token，模拟 markdown-it 的 attrs 插件写入后的状态 */
function fakeImage(attrs: Record<string, string>) {
  const store = new Map(Object.entries(attrs))
  return {
    type: 'image',
    attrGet: (name: string) => store.get(name) ?? null,
    attrSet: (name: string, value: string | null) => {
      if (value === null) store.delete(name)
      else store.set(name, value)
    },
  }
}

function inline(children: unknown[]) {
  return { type: 'inline', children } as never
}

describe('percent image width', () => {
  it('moves a percent width into style so VitePress can fill in real dimensions', () => {
    const image = fakeImage({ src: '../assets/images/a.jpg', alt: 'a', width: '60%' })
    convertPercentWidthAttributes([inline([image])])

    expect(image.attrGet('width')).toBeNull()
    expect(image.attrGet('style')).toBe('width:60%')
    expect(image.attrGet('src')).toBe('../assets/images/a.jpg')
  })

  it('keeps an existing style and ignores pixel widths', () => {
    const styled = fakeImage({ width: '50%', style: 'border:1px' })
    const pixels = fakeImage({ width: '300' })
    const auto = fakeImage({})

    convertPercentWidthAttributes([inline([styled, pixels, auto])])

    expect(styled.attrGet('style')).toBe('border:1px;width:50%')
    expect(pixels.attrGet('width')).toBe('300')
    expect(auto.attrGet('width')).toBeNull()
  })
})

describe('anchor hash decoding', () => {
  it('decodes percent-encoded ids, including CJK headings', () => {
    expect(decodeHashId('#a%20b')).toBe('a b')
    expect(decodeHashId('#%E6%A0%87%E9%A2%98')).toBe('标题')
    expect(decodeHashId('')).toBe('')
  })

  it('keeps malformed hashes instead of throwing', () => {
    expect(decodeHashId('#100%')).toBe('100%')
  })
})
