<script setup lang="ts">
import type { PluginInfo, ReleaseInfo } from '@shared/plugin-types'
import { LATEST_ZOTERO_BETA_VERSION } from '@shared/plugin-constants'
import { getPluginDocUrl } from './plugin-docs'
import { usePluginDownloads } from '@theme/composables/usePluginDownloads'
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import { useMediaQuery } from '@vueuse/core'
import { useData } from 'vitepress'
import { computed } from 'vue'
import { getPluginDisplayName } from './plugin-utils'
import PluginDownloadNotice from './PluginDownloadNotice.vue'
import PluginReleaseCard from './PluginReleaseCard.vue'

const props = defineProps<{
  selectedPlugin?: PluginInfo
  zoteroVersion?: string
}>()

const isShowing = defineModel<boolean>({ required: true })
const locale = usePluginLocale()
const { lang } = useData()
const displayName = computed(() =>
  props.selectedPlugin ? getPluginDisplayName(props.selectedPlugin, lang.value) : '',
)

const isNarrowScreen = useMediaQuery('(max-width: 500px)')
const drawerSize = computed(() => (isNarrowScreen.value ? '100%' : '50%'))
const repoRef = computed(() => props.selectedPlugin?.repo)
const { full, loading, failed, retry } = usePluginDownloads(repoRef)
const releases = computed(() =>
  (full.value?.releases ?? [])
    .map((release) => ({
      release,
      matches: Boolean(
        props.zoteroVersion &&
        release.targetZoteroVersion
          .split(',')
          .some((version) => version.trim() === props.zoteroVersion),
      ),
    }))
    .sort((a, b) => Number(b.matches) - Number(a.matches)),
)
const hasMatchingRelease = computed(() => releases.value.some(({ matches }) => matches))
const docUrl = computed(() =>
  props.selectedPlugin ? getPluginDocUrl(props.selectedPlugin.repo) : undefined,
)
const detailUrl = computed(() =>
  props.selectedPlugin
    ? `${lang.value.startsWith('en') ? '/en/plugins' : '/plugins'}/${props.selectedPlugin.repo}`
    : undefined,
)
const authorReleasesUrl = computed(() =>
  props.selectedPlugin ? `https://github.com/${props.selectedPlugin.repo}/releases` : undefined,
)
</script>

<template>
  <el-drawer
    v-model="isShowing"
    direction="rtl"
    :size="drawerSize"
    modal-class="vp-doc"
    :lock-scroll="true"
    :title="displayName"
  >
    <PluginDownloadNotice />

    <div class="doc-entry">
      <el-link v-if="detailUrl" type="primary" :href="detailUrl" underline="never">
        <el-icon><i-ep-link /></el-icon>
        {{ locale.viewDetails }}
      </el-link>
      <el-link v-if="docUrl" type="primary" :href="docUrl" underline="never">
        <el-icon><i-ep-document /></el-icon>
        {{ locale.docs }}
      </el-link>
      <el-link
        type="primary"
        :href="authorReleasesUrl"
        target="_blank"
        rel="noopener"
        underline="never"
      >
        {{ locale.authorReleases }}
      </el-link>
    </div>

    <div v-if="loading" role="status" aria-busy="true">
      <p>{{ locale.downloadLoading }}</p>
      <el-skeleton :rows="8" animated aria-hidden="true" />
    </div>
    <el-empty v-else-if="failed" :description="locale.downloadLoadFailed" role="status">
      <div class="retry-actions">
        <el-button @click="retry">{{ locale.retry }}</el-button>
        <el-button tag="a" :href="authorReleasesUrl" target="_blank" rel="noopener">
          {{ locale.authorReleases }}
        </el-button>
      </div>
    </el-empty>

    <template v-else-if="selectedPlugin">
      <p v-if="zoteroVersion && !hasMatchingRelease" role="status">
        {{ locale.noCompatibleDownload.replace('{version}', zoteroVersion) }}
      </p>
      <div class="release-list">
        <PluginReleaseCard
          v-for="{ release, matches } in releases"
          :key="release.xpiVersion"
          :repo="selectedPlugin.repo"
          :plugin-display-name="displayName"
          :release="release"
          :recommended-label="
            matches && zoteroVersion
              ? locale.recommendedDownload.replace('{version}', zoteroVersion)
              : undefined
          "
        />
      </div>
    </template>
  </el-drawer>
</template>

<style scoped>
.doc-entry,
.retry-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.doc-entry {
  margin: 0.5rem 0 1rem;
  gap: 16px;
  font-size: 0.9rem;
}

.release-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}
</style>
