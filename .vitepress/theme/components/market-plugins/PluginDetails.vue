<script setup lang="ts">
import { LATEST_ZOTERO_BETA_VERSION } from '@shared/plugin-constants'
import type { PluginFullInfo } from '@shared/plugin-types'
import type { PluginTag } from '@theme/locales/plugin-tags'
import { useData } from 'vitepress'
import { computed, ref, watch } from 'vue'
import { getPluginDocUrl } from './plugin-docs'
import VPTitle from '../ui/VPTitle.vue'
import { getPluginTags } from '@theme/locales/plugin-tags'
import { pluginZoteroVersions } from '@shared/plugin-zotero-versions'
import { formatReleaseDate, getPluginDescription, getPluginDisplayName } from './plugin-utils'
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import { usePluginPageMounted } from '@theme/composables/usePluginPageMounted'
import DownloadIcon from '../icons/DownloadIcon.vue'
import GitHubIcon from '../icons/GitHubIcon.vue'
import PluginDownloadTip from './PluginDownloadTip.vue'
import PluginReleaseCard from './PluginReleaseCard.vue'

const { params, lang } = useData()
const locale = usePluginLocale()

/** 由 `src/plugins/[owner]/[repo].paths.ts` 注入的相关插件摘要 */
interface RelatedPluginItem {
  repo: string
  name: string
  nameZh?: string
  description: string
  summaryZh?: string
  stars: number
}
const isEn = computed(() => lang.value.startsWith('en'))
const pluginBasePath = computed(() => (isEn.value ? '/en/plugins' : '/plugins'))

const plugin = computed<PluginFullInfo | undefined>(() => params.value?.plugin)
const related = computed<RelatedPluginItem[]>(() => params.value?.related ?? [])
const allTags = computed(() => getPluginTags(lang.value))

const displayName = computed(() =>
  plugin.value ? getPluginDisplayName(plugin.value, lang.value) : '',
)
const secondaryName = computed(() =>
  plugin.value && displayName.value !== plugin.value.name ? plugin.value.name : '',
)
const primaryDescription = computed(() =>
  plugin.value ? getPluginDescription(plugin.value, lang.value) : '',
)
const showOriginalDescription = computed(
  () =>
    !isEn.value &&
    Boolean(plugin.value?.summaryZh) &&
    Boolean(plugin.value?.description) &&
    plugin.value?.summaryZh !== plugin.value?.description,
)

const docUrl = computed(() => (plugin.value ? getPluginDocUrl(plugin.value.repo) : undefined))
const homepageUrl = computed(() => (plugin.value ? `https://github.com/${plugin.value.repo}` : ''))
const releasesUrl = computed(() =>
  plugin.value ? `https://github.com/${plugin.value.repo}/releases` : '',
)
const issuesUrl = computed(() =>
  plugin.value ? `https://github.com/${plugin.value.repo}/issues` : '',
)

const latestRelease = computed(() => plugin.value?.releases[0])
const latestVersion = computed(() => {
  const release = latestRelease.value
  if (!release) return ''
  const date = release.releaseDate
    ? `（${formatReleaseDate(release.releaseDate, lang.value)}）`
    : ''
  return `${release.xpiVersion}${date}`
})
const supportedVersions = computed(() =>
  plugin.value ? pluginZoteroVersions(plugin.value.releases).map((v) => `Zotero ${v}`) : [],
)

/** 该插件声明兼容的 Zotero 版本号（降序，用于版本切换按钮） */
const availableZoteroVersions = computed(() => {
  if (!plugin.value) return []
  const versions = new Set<string>()
  for (const release of plugin.value.releases) {
    for (const version of release.targetZoteroVersion.split(',')) {
      const trimmed = version.trim()
      if (trimmed) versions.add(trimmed)
    }
  }
  return [...versions].sort((a, b) => Number(b) - Number(a))
})

const selectedZoteroVersion = ref('')
const mounted = usePluginPageMounted()

watch(
  [() => plugin.value?.repo, mounted],
  () => {
    const versions = availableZoteroVersions.value
    if (!versions.length) {
      selectedZoteroVersion.value = ''
      return
    }
    const queryVersion = mounted.value
      ? new URLSearchParams(window.location.search).get('zotero')
      : null
    if (queryVersion && versions.includes(queryVersion)) {
      selectedZoteroVersion.value = queryVersion
      return
    }
    // 默认优先选中最高正式版（跳过 Beta），无正式版时选最新版本
    const stableVersion = versions.find((v) => Number(v) !== LATEST_ZOTERO_BETA_VERSION)
    selectedZoteroVersion.value = stableVersion ?? versions[0]
  },
  { immediate: true },
)

const filteredReleases = computed(() => {
  const releases = plugin.value?.releases ?? []
  if (!selectedZoteroVersion.value) return releases
  return releases.filter((release) =>
    release.targetZoteroVersion.split(',').some((v) => v.trim() === selectedZoteroVersion.value),
  )
})

function formatZoteroButtonLabel(version: string): string {
  return `Zotero ${version}${Number(version) === LATEST_ZOTERO_BETA_VERSION ? ' Beta' : ''}`
}
const displayTags = computed(() => {
  if (!plugin.value) return []
  const seen = new Set<string>()
  const result: Array<{ key: string; label: string; isFavorite: boolean }> = []
  for (const raw of plugin.value.tags) {
    const clean = raw.replace(/_zh|_en/, '')
    if (seen.has(clean)) continue
    seen.add(clean)
    const found = allTags.value.find((t: PluginTag) => t.value === clean)
    if (found) result.push({ key: clean, label: found.label, isFavorite: clean === 'favorite' })
  }
  return result
})
</script>

<template>
  <article v-if="plugin" class="plugin-detail">
    <nav class="breadcrumb" :aria-label="locale.backToStore">
      <a :href="`${pluginBasePath}/`">← {{ locale.backToStore }}</a>
    </nav>

    <header class="plugin-hero">
      <VPTitle :level="1" id="h1" :text="displayName" />
      <p v-if="secondaryName" class="muted">{{ secondaryName }}</p>
      <p class="summary">{{ primaryDescription }}</p>
      <p v-if="showOriginalDescription" class="muted">
        <strong>{{ locale.originalDescription }}：</strong>{{ plugin.description }}
      </p>

      <el-space wrap>
        <el-button tag="a" href="#downloads" type="primary">
          <el-icon><DownloadIcon /></el-icon>
          <span>{{ locale.download }}</span>
        </el-button>
        <el-button v-if="docUrl" tag="a" :href="docUrl">
          <el-icon><i-ep-document /></el-icon>
          <span>{{ locale.docs }}</span>
        </el-button>
        <el-button tag="a" :href="homepageUrl" target="_blank" rel="noopener">
          <el-icon><GitHubIcon /></el-icon>
          <span>{{ locale.visitHomepage }}</span>
        </el-button>
        <el-button tag="a" :href="releasesUrl" target="_blank" rel="noopener">
          {{ locale.authorReleases }}
        </el-button>
        <el-button tag="a" :href="issuesUrl" target="_blank" rel="noopener">Issues</el-button>
      </el-space>
    </header>

    <section aria-labelledby="overview">
      <VPTitle id="overview" :text="locale.pluginOverview" />
      <el-descriptions :column="2" border>
        <el-descriptions-item :label="locale.author">
          <a :href="`${pluginBasePath}/#author=${encodeURIComponent(plugin.author.name)}`">
            {{ plugin.author.name }}
          </a>
          <template v-if="plugin.author.url">
            （<a :href="plugin.author.url" target="_blank" rel="noopener">GitHub</a>）
          </template>
        </el-descriptions-item>
        <el-descriptions-item :label="locale.pluginStars"
          >⭐ {{ plugin.stars }}</el-descriptions-item
        >
        <el-descriptions-item :label="locale.repoLabel">
          <a :href="homepageUrl" target="_blank" rel="noopener">{{ plugin.repo }}</a>
        </el-descriptions-item>
        <el-descriptions-item v-if="latestVersion" :label="locale.latestVersion">
          <code>{{ latestVersion }}</code>
        </el-descriptions-item>
        <el-descriptions-item
          v-if="supportedVersions.length"
          :label="locale.supportedZotero"
          :span="2"
        >
          <el-space wrap>
            <el-tag v-for="v in supportedVersions" :key="v" type="info" effect="light">
              {{ v }}
            </el-tag>
          </el-space>
        </el-descriptions-item>
        <el-descriptions-item v-if="displayTags.length" :label="locale.tags" :span="2">
          <el-space wrap>
            <el-tag
              v-for="tag in displayTags"
              :key="tag.key"
              :type="tag.isFavorite ? 'success' : 'info'"
              effect="light"
            >
              <a :href="`${pluginBasePath}/#tags=${encodeURIComponent(tag.key)}`">
                {{ tag.label }}
              </a>
            </el-tag>
          </el-space>
        </el-descriptions-item>
        <el-descriptions-item v-if="plugin.keywords?.length" :label="locale.keywords" :span="2">
          <el-space wrap>
            <el-tag v-for="kw in plugin.keywords" :key="kw" type="info" effect="plain">
              {{ kw }}
            </el-tag>
          </el-space>
        </el-descriptions-item>
      </el-descriptions>
    </section>

    <section aria-labelledby="downloads">
      <VPTitle id="downloads" :text="locale.downloadLinks" />
      <div v-if="availableZoteroVersions.length" class="version-switcher">
        <span class="version-label">{{ locale.selectZoteroVersion }}：</span>
        <el-space wrap :size="8">
          <el-button
            v-for="v in availableZoteroVersions"
            :key="v"
            :type="selectedZoteroVersion === v ? 'primary' : 'default'"
            :aria-pressed="selectedZoteroVersion === v"
            @click="selectedZoteroVersion = v"
          >
            {{ formatZoteroButtonLabel(v) }}
          </el-button>
        </el-space>
      </div>
      <div v-if="filteredReleases.length" class="release-grid">
        <PluginReleaseCard
          v-for="release in filteredReleases"
          :key="`${release.xpiVersion}-${release.targetZoteroVersion}`"
          :repo="plugin.repo"
          :plugin-display-name="displayName"
          :release="release"
        />
      </div>
      <PluginDownloadTip class="download-tip" />
    </section>

    <section aria-labelledby="install">
      <VPTitle id="install" :text="locale.installGuide" />
      <ol>
        <li>{{ locale.installStep1 }}</li>
        <li>{{ locale.installStep2 }}</li>
        <li>{{ locale.installStep3 }}</li>
      </ol>
      <p>
        <a href="/user-guide/plugins/about-plugin">{{ locale.installMoreGuide }} →</a>
      </p>
    </section>

    <section v-if="related.length" aria-labelledby="related">
      <VPTitle id="related" :text="locale.relatedPlugins" />
      <div class="related-grid">
        <a
          v-for="item in related"
          :key="item.repo"
          :href="`${pluginBasePath}/${item.repo}`"
          class="related-card"
        >
          <div class="related-header">
            <strong>{{ getPluginDisplayName(item, lang) }}</strong>
            <span class="related-stars">⭐ {{ item.stars }}</span>
          </div>
          <p class="related-desc">{{ getPluginDescription(item, lang) }}</p>
        </a>
      </div>
    </section>
  </article>
</template>

<style scoped>
.breadcrumb {
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.plugin-hero h1 {
  margin-bottom: 0.25rem;
}

/* 栅格内由 gap 控制间距 */
.release-grid :deep(.el-card) {
  height: 100%;
  margin: 0;
}

.version-switcher {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.version-label {
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--vp-c-text-1);
}

.download-tip {
  margin-top: 1rem;
}

.summary {
  font-size: 1.05rem;
  line-height: 1.7;
  margin: 0;
}

.muted {
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
  margin: 0 0 1rem 0;
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
}

.release-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 1rem;
}

.related-card {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 1rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background-color: var(--vp-c-bg-soft);
  text-decoration: none;
  color: inherit;
  transition: border-color 0.2s;
}

.related-card:hover {
  border-color: var(--vp-c-brand-1);
}

.related-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
}

.related-stars {
  font-size: 0.82rem;
  color: var(--vp-c-text-2);
  white-space: nowrap;
}

.related-desc {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
