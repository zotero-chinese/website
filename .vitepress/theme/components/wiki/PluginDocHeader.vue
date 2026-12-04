<script setup lang="ts">
/**
 * 插件文档页头部，由 wiki 的 md 变换注入到一级标题之后。
 *
 * 仓库取自 frontmatter 的 `plugin` 字段，未标注时整体隐藏。
 */
import { computed } from 'vue'
import { useData } from 'vitepress'
import { usePluginDownloads } from '@theme/composables/usePluginDownloads'
import { data as plugins } from '@node/market-plugins/data/plugins.data'
import type { PluginInfo } from '@node/market-plugins/data/plugins.data'
import GitHubIcon from '../icons/GitHubIcon.vue'

const { frontmatter } = useData()

/** 如 windingwind/zotero-better-notes */
const repo = computed<string | undefined>(() => {
  const r = frontmatter.value.plugin
  return typeof r === 'string' && r ? r : undefined
})
const repoRef = computed(() => repo.value)
const { full, failed } = usePluginDownloads(repoRef)

// 元数据优先取商店数据（构建期可得，SSR 即可渲染），其次取按需加载的完整数据
const storePlugin = computed(() =>
  (plugins as PluginInfo[]).find((p) => p.repo.toLowerCase() === repo.value?.toLowerCase()),
)
const pluginName = computed(() => storePlugin.value?.name ?? full.value?.name ?? repo.value ?? '')
const stars = computed(() => storePlugin.value?.stars ?? full.value?.stars)
const author = computed(() => storePlugin.value?.author ?? full.value?.author)
/** 如 "7,8" → "7、8" */
const compatibility = computed(() => {
  const raw =
    storePlugin.value?.releases[0]?.targetZoteroVersion ??
    full.value?.releases[0]?.targetZoteroVersion
  return raw ? raw.replaceAll(',', '、') : undefined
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
/** 跳转商店并自动弹出该插件的下载抽屉 */
const storeUrl = computed(() =>
  repo.value ? `/plugins/#plugin=${encodeURIComponent(repo.value)}` : '',
)
</script>

<template>
  <div v-if="repo" class="plugin-doc-header">
    <div class="info">
      <span class="name">{{ pluginName }}</span>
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
    <div class="actions">
      <el-button tag="a" :href="homepageUrl" target="_blank" rel="noopener">
        <el-icon><GitHubIcon /></el-icon>
        <span>官网</span>
      </el-button>
      <el-button v-if="!failed" tag="a" :href="storeUrl">
        <el-icon><i-ep-download /></el-icon>
        <span>下载</span>
      </el-button>
      <el-button tag="a" :href="issuesUrl" target="_blank" rel="noopener">
        <el-icon><i-ep-chat-dot-round /></el-icon>
        <span>反馈</span>
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.plugin-doc-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin: 1rem 0 1.5rem;
  padding: 1rem 1.25rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background-color: var(--vp-c-bg-soft);
}

.info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.name {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.875rem;
  color: var(--vp-c-text-2);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.actions :deep(.el-button) {
  margin-left: 0;
}

.actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

@media (max-width: 640px) {
  .actions {
    width: 100%;
  }
}
</style>
