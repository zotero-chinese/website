/** 转换器板块在站点配置中的片段。 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = []

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {}

/**
 * 转换器板块落地页的专属描述。
 */
export const landingDescriptions: Record<string, string> = {
  'translators/index.md':
    'Zotero 中文转换器收录了社区维护的网页抓取规则，支持知网、万方、维普、百度学术等中文文献站点，可在 Zotero 中一键抓取中文文献的条目信息。',
  'en/translators/index.md':
    'Zotero translators for Chinese websites, covering CNKI, Wanfang, VIP and Baidu Scholar, maintained by the Chinese community.',
}
