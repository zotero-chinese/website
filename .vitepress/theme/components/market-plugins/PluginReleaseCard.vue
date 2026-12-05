<script setup lang="ts">
import type { ReleaseInfo } from '@node/market-plugins/data/plugin-data'
import { useData } from 'vitepress'
import { computed } from 'vue'
import {
  buildPluginDownloadUrls,
  formatReleaseDate,
  formatTargetZoteroVersions,
  getDownloadSourceLabel,
} from '@theme/utils/plugin-utils'
import { usePluginLocale } from '@theme/composables/usePluginLocale'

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
  <el-card class="release-card">
    <template #header>
      <el-space wrap :size="8">
        <strong>{{ headerTitle }}</strong>
        <el-tag v-if="recommendedLabel" type="success" effect="light" round>
          {{ recommendedLabel }}
        </el-tag>
      </el-space>
    </template>

    <ul class="release-meta">
      <li>{{ locale.pluginVersion }}<code>{{ release.xpiVersion }}</code></li>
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
        <el-space wrap :size="8">
          <el-button
            v-for="(url, source) in downloadUrls"
            :key="source"
            tag="a"
            :href="url"
            :type="source === 'community' ? 'primary' : 'default'"
            size="small"
            rel="noopener"
          >
            {{ getDownloadSourceLabel(String(source), locale) }}
          </el-button>
        </el-space>
      </li>
    </ul>
  </el-card>
</template>

<style scoped>
.release-meta {
  margin: 0;
  padding-left: 1.25rem;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.release-meta li {
  margin: 0.25rem 0;
}

.shield-badge {
  vertical-align: middle;
  max-height: 20px;
  margin: 0;
}
</style>
