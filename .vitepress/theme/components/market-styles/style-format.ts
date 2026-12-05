export const STYLE_FORMAT_OPTIONS = [
  { value: 'author', label: '著者' },
  { value: 'author-date', label: '著者—出版年' },
  { value: 'numeric', label: '顺序编码' },
  { value: 'note', label: '脚注' },
  { value: 'label', label: '标签' },
] as const

export const STYLE_FORMAT_LABELS: Record<string, string> = Object.fromEntries(
  STYLE_FORMAT_OPTIONS.map((item) => [item.value, item.label]),
)

export function formatStyleClass(styleClass?: string): string {
  return styleClass === 'in-text' ? '文内引注' : '脚注'
}

export function formatStyleFormat(citationFormat?: string): string {
  if (!citationFormat) return ''
  return STYLE_FORMAT_LABELS[citationFormat] || citationFormat
}
