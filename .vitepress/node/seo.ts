import type {
  HeadConfig,
  PageData,
  TransformContext,
  TransformPageContext,
  UserConfig,
} from 'vitepress'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { getStyleFieldLabels } from './market-styles/data/style-fields.ts'
import { getDefaultTitle, getTextSummary } from './markdown/text.ts'

const siteUrl = 'https://zotero-chinese.com'

/** 站点名称，用于拼接页面标题 */
const siteName = 'Zotero 中文社区'

/** 页面 description 的最大字符数：百度快照约展示 78 个汉字，超出会被截断 */
const MAX_DESCRIPTION_LENGTH = 150

/** 站点级兜底 description，仅在无法生成专属描述时使用 */
const fallbackDescription =
  'Zotero 中文社区提供 Zotero 中文教程、插件下载、中文 CSL 样式与转换器，帮助中文用户快速上手 Zotero 文献管理软件。'

/** CSL 样式详情页注入的 frontmatter 结构（见 node/market-styles/vite/md-transform.ts） */
interface StyleFrontmatter {
  title?: string
  dir?: string
  style_class?: string
  field: string[]
  summary?: string
  publisher?: string
  contributor?: { name: string }[]
  author?: { name: string }[]
}

/** 从 Markdown 正文提取第一段有意义的文字，跳过 frontmatter、代码块、标题与图片等 */
function extractDescriptionFromSource(source: string): string {
  const body = source
    .replace(/^---[\s\S]*?\n---\s*\n/, '') // frontmatter
    .replace(/<!--[\s\S]*?-->/g, '') // HTML 注释
    .replace(/```[\s\S]*?```/g, '') // 代码块
    .replace(/^:::.*$/gm, '') // 提示块标记

  for (const rawBlock of body.split(/\n\s*\n/)) {
    const block = rawBlock.trim()
    if (!block) continue
    // 跳过标题、图片、列表、表格、纯组件调用
    if (/^#{1,6}\s/.test(block)) continue
    if (block.startsWith('![')) continue
    if (/^<[A-Za-z]/.test(block)) continue
    if (/^[|>:-]/.test(block)) continue
    if (/^\s*[-*+]\s/.test(block)) continue
    if (/^\d+\.\s/.test(block)) continue

    const text = getTextSummary(block, MAX_DESCRIPTION_LENGTH)
    // 过短的段落不足以作为描述
    if (text && text.length >= 15) return text
  }

  return ''
}

/** 读取页面所属的 Markdown 源文件 */
function readSource(relativePath: string): string | undefined {
  const file = path.resolve('src', relativePath)
  if (!existsSync(file)) return undefined
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return undefined
  }
}

/** CSL 详情页的标题与描述：正文由 styles 子模块生成，无 frontmatter title，取注入的 styleData */
function cslPageMeta(pageData: PageData): { title?: string; description?: string } | undefined {
  // 用注入的 styleData 判定页面类型，比路径前缀可靠（relativePath 已应用 rewrites）
  const style = pageData.frontmatter.styleData as StyleFrontmatter | null | undefined
  if (!style) return undefined

  const name = style.title || (style.dir ?? '')
  if (!name) return undefined

  const bits: string[] = []
  // 写入引注格式与学科，覆盖「GB/T 7714」等长尾搜索
  if (style.style_class) bits.push(`引注格式：${style.style_class}`)
  const fieldLabels = getStyleFieldLabels(style.field)
  if (fieldLabels.length !== 0) bits.push(`学科：${fieldLabels.join('、')}`)
  if (style.publisher) bits.push(`出版机构：${style.publisher}`)
  const contributors = [...(style.author ?? []), ...(style.contributor ?? [])]
    .map((v) => v.name)
    .filter(Boolean)
  if (contributors.length) bits.push(`贡献者：${contributors.join('、')}`)

  const description = [
    `「${name}」是 Zotero 中文社区维护的中文 CSL 样式，可用于 Zotero 与 Word 生成符合中文排版习惯的引注与参考文献表。`,
    bits.join('；'),
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, MAX_DESCRIPTION_LENGTH)

  return {
    title: `${name} 参考文献格式`,
    description,
  }
}

/** 转换器详情页的标题与描述：数据在 `pageData.params.translator` */
function translatorPageMeta(
  pageData: PageData,
): { title?: string; description?: string } | undefined {
  if (!pageData.filePath.includes('[translatorID]')) return undefined

  const translator = pageData.params?.translator as
    | {
        header?: { label?: string; creator?: string; target?: string; translatorType?: number }
        testCases?: { type?: string; items?: unknown }[]
      }
    | undefined
  const header = translator?.header
  if (!header?.label) return undefined

  const name = header.label
  const targets = (header.target ?? '')
    .split(/,\s*/)
    .map((v) => v.trim())
    .filter(Boolean)
    // 正则形式的匹配规则对用户无意义，改写成可读提示
    .map((v) => v.replace(/^\^?https\?:\/\//, '').replace(/\(.*$/, ''))

  const description = [
    `「${name}」是 Zotero 中文社区维护的中文网页转换器，可在 Zotero 中一键抓取该网站上的文献条目信息。`,
    targets.length ? `适用网站：${targets.slice(0, 3).join('、')}。` : '',
    header.creator ? `维护者：${header.creator}。` : '',
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, MAX_DESCRIPTION_LENGTH)

  return {
    title: `${name} 网页转换器`,
    description,
  }
}

/** wiki 文档页的描述：多数文档未写 `description`，从正文首段提取 */
function contentPageMeta(pageData: PageData): { description?: string } | undefined {
  // 必须用 filePath（rewrites 前，如 `repos/wiki/...`），relativePath 已是路由路径
  if (!pageData.filePath) return undefined
  if (!/^(repos\/wiki|blog)\//.test(pageData.filePath)) return undefined
  if (pageData.frontmatter.description) return undefined

  const source = readSource(pageData.filePath)
  if (!source) return undefined

  const extracted = extractDescriptionFromSource(source)
  if (!extracted) return undefined

  const title = pageData.frontmatter.title || getDefaultTitle(source)
  return {
    description: title ? `${title}：${extracted}`.slice(0, MAX_DESCRIPTION_LENGTH) : extracted,
  }
}

/**
 * 生成每页唯一的 title 与 description（`transformPageData` 片段）。
 *
 * VitePress 会把缺失的 description 回填为站点级描述，导致数百个页面完全相同。
 */
export const attachPageMeta: UserConfig['transformPageData'] = (
  pageData: PageData,
  _ctx: TransformPageContext,
) => {
  if (pageData.relativePath === '404.md') {
    pageData.frontmatter.head = [
      ...(pageData.frontmatter.head ?? []),
      ['meta', { name: 'robots', content: 'noindex, follow' }],
    ]
    return
  }

  const csl = cslPageMeta(pageData)
  const translator = translatorPageMeta(pageData)
  const content = contentPageMeta(pageData)

  const title = csl?.title ?? translator?.title
  if (title) pageData.title = title

  // wiki 标题补上「Zotero」上下文，提升与「zotero xxx」类查询的匹配度
  if (
    pageData.filePath.startsWith('repos/wiki/') &&
    typeof pageData.title === 'string' &&
    pageData.title !== siteName &&
    !/zotero/i.test(pageData.title)
  ) {
    pageData.title = `Zotero ${pageData.title}`
  }

  // 优先级：frontmatter > 页面类型推导 > 落地页模板 > 标题兜底
  // 不能判断 pageData.description 是否为空——它已被回填为站点级描述
  const landing = landingPageDescription(pageData)
  const description =
    (pageData.frontmatter.description as string | undefined) ||
    csl?.description ||
    translator?.description ||
    content?.description ||
    landing

  const finalDescription =
    description ||
    // 正文过短时用标题 + 站点定位组装，胜过全站共用一条口号
    (() => {
      const pageTitle = pageData.title || (pageData.frontmatter.title as string | undefined)
      if (!pageTitle || pageTitle === siteName) return undefined
      return `${pageTitle} —— ${fallbackDescription}`.slice(0, MAX_DESCRIPTION_LENGTH)
    })()

  if (finalDescription) {
    pageData.description = finalDescription
    pageData.frontmatter.description = finalDescription
  }
}

/** 主要落地页的专属描述：点明页面能提供什么，而非复述站点口号 */
const LANDING_DESCRIPTIONS: Record<string, string> = {
  'index.md':
    'Zotero 中文社区官方站点：提供 Zotero 中文教程（百科全书）、Zotero 插件商店、中文 CSL 样式（含 GB/T 7714 参考文献格式）与中文网页转换器，帮助中文用户快速上手 Zotero 文献管理软件。',
  'about.md':
    '了解 Zotero 中文社区：一个由志愿者组成的中文维护小组，负责维护 Zotero 中文文档、插件商店、中文 CSL 样式与转换器，与 Zotero 官方机构无从属关系。',
  'public/readme.md': 'Zotero 中文社区站点仓库说明。',

  // 百科全书（wiki 子模块）
  'user-guide/index.md':
    'Zotero 百科全书：涵盖安装、添加与编辑条目、管理文库、创建参考文献、同步与备份、插件配置等 Zotero 中文使用教程，并汇总了最常见的问题与解决办法。',

  // 插件商店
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

  // CSL 样式
  'styles/index.md':
    '中文 CSL 样式库收录了 300 余个符合中文排版习惯的参考文献格式，涵盖 GB/T 7714（顺序编码制与著者-出版年制）以及各大高校学位论文格式，可在 Zotero 与 Word 中直接使用。',
  'en/styles/index.md':
    'A collection of Chinese CSL styles covering GB/T 7714 and Chinese university thesis formats, usable in Zotero and Word.',

  // 转换器
  'translators/index.md':
    'Zotero 中文转换器收录了社区维护的网页抓取规则，支持知网、万方、维普、百度学术等中文文献站点，可在 Zotero 中一键抓取中文文献的条目信息。',
  'en/translators/index.md':
    'Zotero translators for Chinese websites, covering CNKI, Wanfang, VIP and Baidu Scholar, maintained by the Chinese community.',

  // 博客
  'blog/index.md': 'Zotero 中文社区的博客，发布版本更新说明、插件与样式动态以及社区活动记录。',
  'repos/blog/index.md': 'Zotero 中文社区博客文章归档，包含版本更新说明与社区动态。',
}

/**
 * 取用落地页专属描述
 *
 * 传入的仍是原始源文件路径，需同时兼容中英文两种目录布局。
 */
function landingPageDescription(pageData: PageData): string | undefined {
  const key = pageData.filePath
  if (key && LANDING_DESCRIPTIONS[key]) return LANDING_DESCRIPTIONS[key]
  return undefined
}

/**
 * 判断是否为应被搜索引擎收录的页面
 *
 * 传入的是 rewrites 之前的原始路径（`pageData.filePath`）。
 * 仓库自述、行为准则、贡献者名单等页面在站点导航中不可达，
 * 收录它们只会在搜索结果里制造噪音。
 */
function isIndexable(filePath: string): boolean {
  if (!filePath) return false // 虚拟页面（如 404）
  if (filePath === '404.md') return false
  if (/^(AGENTS|README|code_of_conduct|contributors?)\.md$/i.test(filePath)) return false
  if (/\.vitepress\//.test(filePath)) return false
  return true
}

/** 由页面路径推导站点内 URL；以 `/` 开头，目录形式页面保留尾部斜杠 */
function resolveRoutePath(page: string): string {
  const isIndex = /(^|\/)index\.md$/.test(page)
  // 先去首尾斜杠再统一拼接，否则 `plugins/index.md` 会得到 `plugins//`
  const slug = page
    .replace(/(^|\/)index\.md$/, '')
    .replace(/\.md$/, '')
    .replace(/\/{2,}/g, '/')
    .replace(/^\//, '')
    .replace(/\/$/, '')

  if (!slug) return '/'
  return isIndex ? `/${slug}/` : `/${slug}`
}

/**
 * 补齐页面 head（`transformHead` 片段）：canonical、绝对化的 og 地址、
 * 语言互链与 JSON-LD 结构化数据。
 */
export const attachPageHead: UserConfig['transformHead'] = async (ctx: TransformContext) => {
  const { page, siteData, pageData, title, description } = ctx

  // `page` 是 rewrites 之后的路径，按输出约定推导 URL：
  //   `index.md` → `/`、`plugins/index.md` → `/plugins/`、`about.md` → `/about`
  const canonical = `${siteUrl}${resolveRoutePath(page)}`

  const head: HeadConfig[] = []

  if (isIndexable(pageData.filePath)) {
    head.push(['link', { rel: 'canonical', href: canonical }])
  }

  head.push(['meta', { property: 'og:url', content: canonical }])
  head.push(['meta', { property: 'og:image', content: `${siteUrl}/logo.png` }])
  head.push(['meta', { property: 'og:site_name', content: siteName }])
  head.push(['meta', { property: 'og:title', content: title }])
  head.push(['meta', { property: 'og:description', content: description }])
  head.push([
    'meta',
    { property: 'og:locale', content: siteData.lang === 'en-US' ? 'en_US' : 'zh_CN' },
  ])
  // 摘要与图片：百度、必应、Twitter/X 等平台的通用卡片
  head.push(['meta', { name: 'twitter:card', content: 'summary' }])
  head.push(['meta', { name: 'twitter:title', content: title }])
  head.push(['meta', { name: 'twitter:description', content: description }])
  head.push(['meta', { name: 'twitter:image', content: `${siteUrl}/logo.png` }])

  // 站点验证：值由构建环境提供（GitHub Actions 中来自 `${{ vars.* }}`）。
  // 三者互相独立，任一缺失都不应影响其余 head 标签的输出。
  const baiduVerification = process.env.BAIDU_SITE_VERIFICATION
  if (baiduVerification) {
    head.push(['meta', { name: 'baidu-site-verification', content: baiduVerification }])
  }
  const googleVerification = process.env.GOOGLE_SITE_VERIFICATION
  if (googleVerification) {
    head.push(['meta', { name: 'google-site-verification', content: googleVerification }])
  }
  const bingVerification = process.env.BING_SITE_VERIFICATION
  if (bingVerification) {
    head.push(['meta', { name: 'msvalidate.01', content: bingVerification }])
  }

  // 中英文页面互相声明，帮助搜索引擎识别语言版本而非重复内容。
  // 注意 `en/` 前缀只对确实存在的英文页面生效。
  const routePath = resolveRoutePath(page)
  const isEn = page.startsWith('en/')
  const counterpart = isEn ? routePath.replace(/^\/en(?=\/|$)/, '') || '/' : `/en${routePath}`
  head.push([
    'link',
    {
      rel: 'alternate',
      hreflang: isEn ? 'zh-CN' : 'en',
      href: `${siteUrl}${counterpart}`,
    },
  ])
  head.push(['link', { rel: 'alternate', hreflang: 'x-default', href: canonical }])

  head.push(...buildStructuredData({ canonical, title, description, pageData, siteData }))

  return head

  interface StructuredDataInput {
    canonical: string
    title: string
    description: string
    pageData: PageData
    siteData: TransformContext['siteData']
  }

  /**
   * 生成 JSON-LD 结构化数据
   *
   * 首页输出 WebSite + Organization（带 SearchAction，便于搜索引擎识别站内搜索），
   * 内容页输出 TechArticle / Article + BreadcrumbList。
   */
  function buildStructuredData(input: StructuredDataInput): HeadConfig[] {
    const { canonical, title, description, pageData, siteData } = input
    // 首页：文件路径为 `index.md`
    const isHome = pageData.filePath === 'index.md'

    const organization = {
      '@type': 'Organization',
      '@id': `${siteUrl}/#organization`,
      name: siteName,
      url: siteUrl,
      logo: `${siteUrl}/logo.png`,
      sameAs: ['https://github.com/zotero-chinese', 'https://gitee.com/zotero-chinese'],
    }

    const graph: Record<string, unknown>[] = []

    if (isHome) {
      graph.push({
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: siteName,
        description,
        inLanguage: siteData.lang,
        publisher: { '@id': `${siteUrl}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${siteUrl}/user-guide/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      })
      graph.push(organization)
    } else if (isIndexable(pageData.filePath)) {
      graph.push(organization)

      const isArticle = /^(repos\/wiki|blog)\//.test(pageData.filePath)
      const lastUpdated = pageData.lastUpdated
      graph.push({
        '@type': isArticle ? 'TechArticle' : 'WebPage',
        '@id': `${canonical}#page`,
        url: canonical,
        name: title,
        description,
        inLanguage: siteData.lang,
        isPartOf: { '@id': `${siteUrl}/#website` },
        ...(isArticle
          ? {
              headline: title,
              ...(lastUpdated
                ? {
                    dateModified: new Date(lastUpdated).toISOString(),
                  }
                : {}),
            }
          : {}),
      })

      // 面包屑：用 URL 分段构造，帮助搜索引擎理解站点层级
      const segments = canonical.replace(siteUrl, '').split('/').filter(Boolean)
      if (segments.length > 0) {
        const itemListElement = [{ '@type': 'ListItem', position: 1, name: '首页', item: siteUrl }]
        let acc = ''
        segments.forEach((segment, index) => {
          acc += `/${segment}`
          itemListElement.push({
            '@type': 'ListItem',
            position: index + 2,
            name: index === segments.length - 1 ? title : decodeURIComponent(segment),
            item: `${siteUrl}${acc}`,
          })
        })
        graph.push({
          '@type': 'BreadcrumbList',
          '@id': `${canonical}#breadcrumb`,
          itemListElement,
        })
      }
    }

    if (graph.length === 0) return []

    return [
      [
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }),
      ],
    ]
  }
}
