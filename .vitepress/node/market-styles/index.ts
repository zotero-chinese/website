/** CSL 样式板块在站点配置中的片段。 */

/** 不参与构建的源文件（相对 srcDir） */
export const srcExclude: string[] = ['repos/styles/src/index.md']

/** 原文目录 → 站点路径 */
export const rewrites: Record<string, string> = {
  'repos/styles/src/:id+': 'styles/:id+',
}

/**
 * 样式板块落地页的专属描述。
 */
export const landingDescriptions: Record<string, string> = {
  'styles/index.md':
    '中文 CSL 样式库收录了 300 余个符合中文排版习惯的参考文献格式，涵盖 GB/T 7714（顺序编码制与著者-出版年制）以及各大高校学位论文格式，可在 Zotero 与 Word 中直接使用。',
  'en/styles/index.md':
    'A collection of Chinese CSL styles covering GB/T 7714 and Chinese university thesis formats, usable in Zotero and Word.',
}
