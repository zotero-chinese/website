/**
 * CSL 学科分类（`cs:category[@field]`）的中文名称。
 * https://zotero-chinese.com/csl-dev-guide/specification#附录-i-学科分类
 */
export interface StyleField {
  value: string
  label: string
}

export const styleFields: StyleField[] = [
  { value: 'anthropology', label: '人类学' },
  { value: 'astronomy', label: '天文学' },
  { value: 'biology', label: '生物学' },
  { value: 'botany', label: '植物学' },
  { value: 'chemistry', label: '化学' },
  { value: 'communications', label: '传播学' },
  { value: 'engineering', label: '工程学' },
  { value: 'generic-base', label: '※通用基础' },
  { value: 'geography', label: '地理学' },
  { value: 'geology', label: '地质学' },
  { value: 'history', label: '历史学' },
  { value: 'humanities', label: '人文学科' },
  { value: 'law', label: '法学' },
  { value: 'linguistics', label: '语言学' },
  { value: 'literature', label: '文学' },
  { value: 'math', label: '数学' },
  { value: 'medicine', label: '医学' },
  { value: 'philosophy', label: '哲学' },
  { value: 'physics', label: '物理学' },
  { value: 'political_science', label: '政治学' },
  { value: 'psychology', label: '心理学' },
  { value: 'science', label: '自然科学' },
  { value: 'social_science', label: '社会科学' },
  { value: 'sociology', label: '社会学' },
  { value: 'theology', label: '神学' },
  { value: 'zoology', label: '动物学' },
]

const labels = new Map(styleFields.map((v) => [v.value, v.label]))

export function getStyleFieldLabel(value: string): string {
  return labels.get(value) ?? value
}

export function getStyleFieldLabels(field: string[] | undefined): string[] {
  return field ? field.map((v) => getStyleFieldLabel(v)) : []
}

export function getStyleFieldOptions(available: Iterable<string>): StyleField[] {
  const set = new Set(available)
  return styleFields
    .filter((v) => set.has(v.value))
    .sort((a, b) => a.label.localeCompare(b.label, 'zh'))
}
