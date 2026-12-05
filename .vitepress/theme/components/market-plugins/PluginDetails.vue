<script setup lang="ts">
import type { PluginFullInfo } from '@node/market-plugins/data/plugin-data'
import type { RelatedPluginItem } from '@node/market-plugins/data/plugin-paths'
import type { PluginTag } from '@node/market-plugins/data/plugin-tags'
import { getPluginDocUrl } from '@node/market-plugins/data/plugin-docs'
import { getPluginTags } from '@node/market-plugins/data/plugin-tags'
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import { useData } from 'vitepress'
import { computed } from 'vue'
import {
  formatReleaseDate,
  getPluginDescription,
  getPluginDisplayName,
  getSupportedZoteroVersions,
} from '@node/market-plugins/data/plugin-utils'
import DownloadIcon from '../icons/DownloadIcon.vue'
import GitHubIcon from '../icons/GitHubIcon.vue'
import PluginDownloadNotice from './PluginDownloadNotice.vue'
import PluginReleaseCard from './PluginReleaseCard.vue'

const { params, lang } = useData()
const locale = usePluginLocale()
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

const supportedVersions = computed(() =>
  plugin.value ? getSupportedZoteroVersions(plugin.value.releases).map((v) => `Zotero ${v}`) : [],
)

const displayTags = computed(() => {
  if (!plugin.value) return []
  const seen = new Set<string>()
  const result: Array<{ key: string; label: string; isFavorite: boolean }> = []
  for (const raw of plugin.value.tags) {
    const clean = raw.replace(/_zh|_en/, '')
    if (seen.has(clean)) continue
    seen.add(clean)
    const found = allTags.value.find((t: PluginTag) => t.value === clean)
    if (found) {
      result.push({
        key: clean,
        label: found.label,
        isFavorite: clean === 'favorite',
      })
    }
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
      <div class="title-block">
        <h1>{{ displayName }}</h1>
        <p v-if="secondaryName" class="secondary-name">{{ secondaryName }}</p>
      </div>
      <p class="summary">{{ primaryDescription }}</p>
      <p v-if="showOriginalDescription" class="original-desc">
        <strong>{{ locale.originalDescription }}：</strong>{{ plugin.description }}
      </p>

      <div class="hero-actions">
        <a href="#downloads" class="action-btn primary">
          <el-icon><DownloadIcon /></el-icon>
          <span>{{ locale.download }}</span>
        </a>
        <a v-if="docUrl" :href="docUrl" class="action-btn">
          <el-icon><i-ep-document /></el-icon>
          <span>{{ locale.docs }}</span>
        </a>
        <a :href="homepageUrl" target="_blank" rel="noopener" class="action-btn">
          <el-icon><GitHubIcon /></el-icon>
          <span>{{ locale.visitHomepage }}</span>
        </a>
        <a :href="releasesUrl" target="_blank" rel="noopener" class="action-btn">
          <span>{{ locale.authorReleases }}</span>
        </a>
        <a :href="issuesUrl" target="_blank" rel="noopener" class="action-btn">
          <span>Issues</span>
        </a>
      </div>
    </header>

    <section aria-labelledby="overview">
      <h2 id="overview">{{ locale.pluginOverview }}</h2>
      <div class="meta-grid">
        <div class="meta-item">
          <span class="meta-label">{{ locale.author }}</span>
          <span class="meta-value">
            <a :href="`${pluginBasePath}/#author=${encodeURIComponent(plugin.author.name)}`">
              {{ plugin.author.name }}
            </a>
            <template v-if="plugin.author.url">
              （<a :href="plugin.author.url" target="_blank" rel="noopener">GitHub</a>）
            </template>
          </span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ locale.pluginStars }}</span>
          <span class="meta-value">★ {{ plugin.stars }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ locale.repoLabel }}</span>
          <span class="meta-value">
            <a :href="homepageUrl" target="_blank" rel="noopener">{{ plugin.repo }}</a>
          </span>
        </div>
        <div v-if="latestRelease" class="meta-item">
          <span class="meta-label">{{ locale.latestVersion }}</span>
          <span class="meta-value">
            <code>{{ latestRelease.xpiVersion }}</code>
          </span>
        </div>
        <div v-if="plugin.lastUpdated" class="meta-item">
          <span class="meta-label">{{ locale.releaseUpdatedAt }}</span>
          <span class="meta-value">{{ formatReleaseDate(plugin.lastUpdated, lang) }}</span>
        </div>
        <div v-if="supportedVersions.length" class="meta-item meta-span-2">
          <span class="meta-label">{{ locale.supportedZotero }}</span>
          <span class="meta-value tag-list">
            <span v-for="v in supportedVersions" :key="v" class="pill pill-version">{{ v }}</span>
          </span>
        </div>
        <div v-if="displayTags.length" class="meta-item meta-span-2">
          <span class="meta-label">{{ locale.tags }}</span>
          <span class="meta-value tag-list">
            <a
              v-for="tag in displayTags"
              :key="tag.key"
              :href="`${pluginBasePath}/#tags=${encodeURIComponent(tag.key)}`"
              class="pill"
              :class="{ 'pill-fav': tag.isFavorite }"
            >
              {{ tag.label }}
            </a>
          </span>
        </div>
        <div v-if="plugin.keywords?.length" class="meta-item meta-span-2">
          <span class="meta-label">{{ locale.keywords }}</span>
          <span class="meta-value tag-list">
            <span v-for="kw in plugin.keywords" :key="kw" class="pill">{{ kw }}</span>
          </span>
        </div>
      </div>
    </section>

    <section aria-labelledby="downloads">
      <h2 id="downloads">{{ locale.downloadLinks }}</h2>

      <PluginDownloadNotice />

      <div v-if="plugin.releases.length" class="release-list">
        <PluginReleaseCard
          v-for="release in plugin.releases"
          :key="`${release.xpiVersion}-${release.targetZoteroVersion}`"
          :repo="plugin.repo"
          :plugin-display-name="displayName"
          :release="release"
        />
      </div>
    </section>

    <section aria-labelledby="install">
      <h2 id="install">{{ locale.installGuide }}</h2>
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
      <h2 id="related">{{ locale.relatedPlugins }}</h2>
      <div class="related-grid">
        <a
          v-for="item in related"
          :key="item.repo"
          :href="`${pluginBasePath}/${item.repo}`"
          class="related-card"
        >
          <div class="related-header">
            <strong>{{ getPluginDisplayName(item, lang) }}</strong>
            <span class="related-stars">★ {{ item.stars }}</span>
          </div>
          <p class="related-desc">
            {{ getPluginDescription(item, lang) }}
          </p>
        </a>
      </div>
    </section>
  </article>
</template>

<style scoped>
.plugin-detail {
  max-width: 920px;
  margin: 0 auto;
}

.breadcrumb {
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.plugin-hero {
  margin-bottom: 2rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.title-block h1 {
  margin-bottom: 0.25rem;
}

.secondary-name {
  margin: 0 0 0.75rem;
  font-size: 1rem;
  color: var(--vp-c-text-2);
}

.summary {
  font-size: 1.05rem;
  line-height: 1.7;
  color: var(--vp-c-text-1);
}

.original-desc {
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background-color: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  text-decoration: none;
  font-weight: 500;
  font-size: 0.9rem;
  transition:
    border-color 0.2s,
    background-color 0.2s;
}

.action-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.action-btn.primary {
  background-color: var(--vp-c-brand-3);
  border-color: var(--vp-c-brand-3);
  color: #fff;
}

.action-btn.primary:hover {
  background-color: var(--vp-c-brand-2);
  color: #fff;
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem 1.25rem;
  padding: 1rem 1.25rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background-color: var(--vp-c-bg-soft);
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.meta-span-2 {
  grid-column: span 2;
}

.meta-label {
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
}

.meta-value {
  font-size: 0.95rem;
  color: var(--vp-c-text-1);
  overflow-wrap: anywhere;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.pill {
  display: inline-block;
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  font-size: 0.82rem;
  background-color: var(--vp-c-default-soft);
  color: var(--vp-c-text-1);
  text-decoration: none;
}

.pill-version {
  background-color: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.pill-fav {
  background-color: var(--vp-c-tip-soft);
  color: var(--vp-c-tip-1);
}

.release-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1rem;
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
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

@media (max-width: 640px) {
  .meta-grid {
    grid-template-columns: 1fr;
  }
  .meta-span-2 {
    grid-column: span 1;
  }
}
</style>
