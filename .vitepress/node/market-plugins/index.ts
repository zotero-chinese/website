/** 插件商店板块在站点配置中的片段。 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = []

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {}

/**
 * 插件板块落地页的专属描述。
 *
 * 这些页面是「zotero 插件」类高意图关键词的着陆页，
 * 描述需要明确点出页面能提供什么，而不是复述站点口号。
 */
export const landingDescriptions: Record<string, string> = {
  'plugins/index.md':
    'Zotero 插件商店收录了社区维护的中文插件，支持按 Zotero 版本、功能标签与作者筛选排序，并为每个插件提供国内镜像下载地址，解决 GitHub 下载缓慢的问题。',
  'en/plugins/index.md':
    'The Zotero Plugin Store lists community-maintained plugins with version and tag filters, plus download mirrors for users in mainland China.',
  'plugins/charts.md':
    'Zotero 插件排行榜：按 GitHub Star 数与下载量对社区插件排序，帮助用户快速发现最受欢迎的 Zotero 插件。',
  'plugins/deprecated.md':
    '已停止维护的 Zotero 插件清单，标明其最后的兼容版本与替代方案，避免安装后无法使用。',
  'plugins/value-added.md':
    'Zotero 付费插件与增值服务清单，记录各插件的收费方式与功能范围，供用户按需选择。',
}
