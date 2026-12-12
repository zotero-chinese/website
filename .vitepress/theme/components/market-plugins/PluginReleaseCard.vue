<script setup lang="ts">
import type { ReleaseInfo } from '@shared/plugin-types'
import { useData } from 'vitepress'
import { computed } from 'vue'
import {
  buildPluginDownloadUrls,
  formatReleaseDate,
  formatTargetZoteroVersions,
  getDownloadSourceLabel,
} from './plugin-utils'
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import DownloadIcon from '../icons/DownloadIcon.vue'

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
  <el-card shadow="hover" class="release-card">
    <template #header>
      <div class="release-header">
        <strong>{{ headerTitle }}</strong>
        <el-tag v-if="recommendedLabel" type="success" effect="light" round>
          {{ recommendedLabel }}
        </el-tag>
      </div>
    </template>

    <dl class="release-meta">
      <dt>{{ locale.pluginVersion }}</dt>
      <dd>
        <code>{{ release.xpiVersion }}</code>
      </dd>
      <dt>{{ locale.releaseDate }}</dt>
      <dd>{{ releaseDateText }}</dd>
      <dt>{{ locale.range }}</dt>
      <dd>Zotero {{ release.minZoteroVersion }} — {{ release.maxZoteroVersion }}</dd>
      <dt>{{ locale.downloadCount }}</dt>
      <dd>
        <img
          :alt="`${pluginDisplayName} ${release.tagName} ${locale.downloadCount}`"
          :src="`https://img.shields.io/github/downloads/${repo}/${release.tagName}/total`"
          loading="lazy"
          class="shield-badge"
        />
      </dd>
    </dl>

    <template #footer>
      <el-space wrap :size="8">
        <el-button
          v-for="(url, source) in downloadUrls"
          :key="source"
          tag="a"
          :href="url"
          :type="source === 'community' ? 'primary' : 'default'"
          size="default"
          rel="noopener"
        >
          <el-icon v-if="source === 'community'"><DownloadIcon /></el-icon>
          <span>{{ getDownloadSourceLabel(String(source), locale) }}</span>
        </el-button>
      </el-space>
    </template>
  </el-card>
</template>

<style scoped>
.release-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.release-meta {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.25rem 0.75rem;
  margin: 0;
  font-size: 0.9rem;
}

.release-meta dt {
  color: var(--vp-c-text-2);
}

.release-meta dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.shield-badge {
  vertical-align: middle;
  max-height: 20px;
  margin: 0;
}
</style>
