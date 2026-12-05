/** 转换器市场的数据契约：上游 dashboard.json 的字段与页面使用的精简结构 */

export interface Translator {
  header: TranslatorHeader
  testCases: Array<testCase>
  zhLabel: string
  /** 上游 CI 用 `git log -n 3` 生成，构建期会转成 `page.git` 并从页面数据中移除 */
  trends?: Array<{
    author: string
    date: string
    message: string
  }>
}

export interface testCase {
  type: string
  url?: string
  input?: string
  items:
    | Array<{
        [key: string]: any
        itemType: string
        notes?: Array<string | { title?: string; note: string }>
        seeAlso?: Array<string>
      }>
    | 'multiple'
}

export interface TranslatorHeader {
  translatorID: string
  label: string
  creator: string
  target: string
  minVersion: string
  maxVersion: string
  priority: number
  inRepository: boolean
  translatorType: number
  browserSupport: string
  lastUpdated: string
}

export interface Translators {
  [fileName: string]: Translator
}

export interface TranslatorLittle extends Pick<
  TranslatorHeader,
  'translatorID' | 'label' | 'creator' | 'target' | 'translatorType' | 'lastUpdated'
> {
  zhLabel: string
  itemTypes: Array<string>
}
