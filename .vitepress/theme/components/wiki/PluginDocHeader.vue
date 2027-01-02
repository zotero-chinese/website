<script setup lang="ts">
// 由 wiki 的 md 变换注入到一级标题之后，仓库取自 frontmatter 的 `plugin` 字段
import { computed } from 'vue'
import { useData } from 'vitepress'
import { usePluginDownloads } from '@theme/composables/usePluginDownloads'
import { useSiteData } from '@theme/composables/useSiteData'
import type { PluginInfo } from '@shared/plugin-types'
import { pluginZoteroVersions } from '@shared/plugin-zotero-versions'
import GitHubIcon from '../icons/GitHubIcon.vue'

const { frontmatter } = useData()

/** 如 windingwind/zotero-better-notes */
const repo = computed<string | undefined>(() => {
  const r = frontmatter.value.plugin
  return typeof r === 'string' && r ? r : undefined
})
const repoRef = computed(() => repo.value)
const { full } = usePluginDownloads(repoRef)

// 元数据优先取商店数据（构建期可得，SSR 即可渲染），其次取按需加载的完整数据
const {
  data: storePluginData,
  raw: storePluginRaw,
  elementId: storePluginElementId,
} = useSiteData('plugins', {
  pick: (data) =>
    (data.plugins as PluginInfo[]).find(
      (p) => p.repo.toLowerCase() === repo.value?.toLowerCase(),
    ) ?? null,
})
const storePlugin = computed(() => storePluginData.value ?? undefined)
const pluginName = computed(() => storePlugin.value?.name ?? full.value?.name ?? repo.value ?? '')
const stars = computed(() => storePlugin.value?.stars ?? full.value?.stars)
const author = computed(() => storePlugin.value?.author ?? full.value?.author)
/** 如 "7,8" → "7、8" */
const compatibility = computed(() => {
  const versions =
    storePlugin.value?.zoteroVersions ?? pluginZoteroVersions(full.value?.releases ?? [])
  return versions.length ? versions.join('、') : undefined
})
/** ISO 8601 */
const lastUpdated = computed(
  () => storePlugin.value?.lastUpdated ?? full.value?.releases[0]?.releaseDate,
)
const updatedAt = computed(() =>
  lastUpdated.value ? new Date(lastUpdated.value).toLocaleDateString('zh-CN') : undefined,
)

const homepageUrl = computed(() => (repo.value ? `https://github.com/${repo.value}` : ''))
const issuesUrl = computed(() => (repo.value ? `https://github.com/${repo.value}/issues/new` : ''))
/** 商店详情页 */
const storeUrl = computed(() => (repo.value ? `/plugins/${repo.value}` : ''))
</script>

<template>
  <div :id="storePluginElementId" hidden aria-hidden="true" v-html="storePluginRaw"></div>
  <el-card v-if="repo" shadow="hover" class="plugin-doc-header">
    <div class="info">
      <strong>{{ pluginName }}</strong>
      <span class="meta">
        <template v-if="stars !== undefined">
          <el-icon>
            <i-ep-star-filled />
          </el-icon>
          <span>{{ stars }}</span>
        </template>
        <template v-if="author">
          <el-divider direction="vertical" />
          <el-link
            :href="author.url"
            target="_blank"
            rel="noopener"
            class="author"
            underline="never"
          >
            {{ author.name }}
          </el-link>
        </template>
        <template v-if="compatibility">
          <el-divider direction="vertical" />
          <span>兼容性：Zotero {{ compatibility }}</span>
        </template>
        <template v-if="updatedAt">
          <el-divider direction="vertical" />
          <span>更新于 {{ updatedAt }}</span>
        </template>
      </span>
    </div>
    <el-space wrap>
      <el-button tag="a" :href="storeUrl" type="primary">
        <el-icon><i-ep-download /></el-icon>
        <span>插件详情</span>
      </el-button>
      <el-button tag="a" :href="homepageUrl" target="_blank" rel="noopener">
        <el-icon><GitHubIcon /></el-icon>
        <span>官网</span>
      </el-button>
      <el-button tag="a" :href="issuesUrl" target="_blank" rel="noopener">
        <el-icon><i-ep-chat-dot-round /></el-icon>
        <span>反馈</span>
      </el-button>
    </el-space>
  </el-card>
</template>

<style scoped>
.plugin-doc-header {
  margin: 1rem 0 1.5rem;
}

.plugin-doc-header :deep(.el-card__body) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.875rem;
  color: var(--vp-c-text-2);
}
</style>
