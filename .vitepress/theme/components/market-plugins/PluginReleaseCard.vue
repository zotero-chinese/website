<script setup lang="ts">
import type { ReleaseInfo } from '@node/market-plugins/data/plugins.data'
import { buildPluginDownloadUrls } from '@theme/composables/usePluginDownloads'
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import { useData } from 'vitepress'
import { computed } from 'vue'
import {
  formatReleaseDate,
  formatTargetZoteroVersions,
  getDownloadSourceLabel,
} from '@node/market-plugins/data/plugin-utils'

const props = defineProps<{
  repo: string
  pluginDisplayName: string
  release: ReleaseInfo
  recommendedLabel?: string
}>()

const locale = usePluginLocale()
const { lang } = useData()

const headerTitle = computed(() => formatTargetZoteroVersions(props.release, locale.value))
const downloadUrls = computed(() => buildPluginDownloadUrls(props.repo, props.release))
const releaseDateText = computed(() => formatReleaseDate(props.release.releaseDate, lang.value))
</script>

<template>
  <div class="release-card">
    <div class="release-header">
      <h3 class="release-title">{{ headerTitle }}</h3>
      <span v-if="recommendedLabel" class="recommended-badge">{{ recommendedLabel }}</span>
    </div>
    <ul class="release-meta">
      <li>
        {{ locale.pluginVersion }}<code>{{ release.xpiVersion }}</code>
      </li>
      <li>{{ locale.releaseDate }}{{ releaseDateText }}</li>
      <li>
        {{ locale.range }}Zotero {{ release.minZoteroVersion }} — {{ release.maxZoteroVersion }}
      </li>
      <li>
        {{ locale.downloadCount }}
        <img
          :alt="`${pluginDisplayName} ${release.tagName} ${locale.downloadCount}`"
          :src="`https://img.shields.io/github/downloads/${repo}/${release.tagName}/total`"
          loading="lazy"
          class="shield-badge"
        />
      </li>
      <li>
        {{ locale.downloadLink }}
        <div class="download-actions">
          <a
            v-for="(url, source) in downloadUrls"
            :key="source"
            :href="url"
            class="mirror-btn"
            :class="{ 'mirror-btn-primary': source === 'community' }"
            rel="noopener"
          >
            {{ getDownloadSourceLabel(String(source), locale) }}
          </a>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.release-card {
  padding: 1rem 1.25rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background-color: var(--vp-c-bg-soft);
  line-height: 1.65;
  font-size: var(--vp-custom-block-font-size);
}

.release-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 0.65rem;
  margin-bottom: 0.65rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.release-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.recommended-badge {
  display: inline-block;
  padding: 0.1rem 0.55rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 500;
  background-color: var(--vp-c-tip-soft);
  color: var(--vp-c-tip-1);
}

.release-meta {
  margin: 0;
  padding-left: 1.25rem;
}

.release-meta li {
  margin: 0.25rem 0;
  overflow-wrap: anywhere;
}

.shield-badge {
  display: inline;
  vertical-align: middle;
  max-height: 20px;
  margin: 0;
}

.download-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.45rem;
}

.mirror-btn {
  display: inline-flex;
  align-items: center;
  padding: 0.35rem 0.85rem;
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
  background-color: var(--vp-c-bg);
  color: var(--vp-c-brand-1);
  text-decoration: none;
  font-size: 0.88rem;
  font-weight: 500;
}

.mirror-btn:hover {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
}

.mirror-btn-primary {
  border-color: var(--vp-c-brand-3);
  background-color: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
</style>
