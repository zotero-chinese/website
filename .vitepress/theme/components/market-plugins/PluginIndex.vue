<script setup lang="ts">
import { LATEST_ZOTERO_VERSION } from '@shared/plugin-constants'
import { useSiteData } from '@theme/composables/useSiteData'
import { getPluginDocUrl } from './plugin-docs'
import { searchPlugins } from './plugin-search'
import { getPluginTags } from '@theme/locales/plugin-tags'
import MarketSearch from '@theme/components/market/MarketSearch.vue'
import MarketTagsFilter from '@theme/components/market/MarketTagsFilter.vue'
import MarketToolBar from '@theme/components/market/MarketToolbar.vue'
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import { usePluginPageMounted } from '@theme/composables/usePluginPageMounted'
import type { UrlParams } from '@vueuse/core'
import { useUrlSearchParams } from '@vueuse/core'

import { useData, useRouter } from 'vitepress'
import { computed, watch } from 'vue'
import PluginAuthorCard from './PluginAuthorCard.vue'
import PluginCard from './PluginCard.vue'

const locale = usePluginLocale()
const { lang } = useData()
const router = useRouter()

const {
  data: pluginStore,
  raw: pluginStoreRaw,
  elementId: pluginStoreElementId,
} = useSiteData('plugins')
const plugins = computed(() => pluginStore.value?.plugins ?? [])
const pluginDocs = computed(() => pluginStore.value?.docs ?? [])

const allTags = computed(() => getPluginTags(lang.value))

const query = useUrlSearchParams('hash-params', { removeFalsyValues: false })
const mounted = usePluginPageMounted()
const filters = computed<UrlParams>(() => (mounted.value ? query : {}))

// URL parameters may be repeated; a single-value control uses the first value.
function stringParam(key: string, fallback = '') {
  return computed({
    get: () => {
      const value = filters.value[key]
      return (Array.isArray(value) ? value[0] : value) ?? fallback
    },
    set: (value: string) => {
      query[key] = value
    },
  })
}

const sortBy = stringParam('sort', 'stars')
const defaultZoteroVersion = String(LATEST_ZOTERO_VERSION)
const zotero = stringParam('zotero', defaultZoteroVersion)
const allSupportedZotero = Array.from({ length: LATEST_ZOTERO_VERSION - 5 }, (_, i) =>
  String(i + 6),
)
const searchText = stringParam('search')
const selectedAuthor = stringParam('author')
const pluginParam = stringParam('plugin')
const selectedTags = computed({
  get: () => [filters.value.tags ?? []].flat().filter(Boolean),
  set: (tags: string[]) => {
    if (tags.length) query.tags = tags
    else delete query.tags
  },
})

const matchingPlugins = computed(() => {
  const langSuffix = lang.value.startsWith('en') ? '_en' : '_zh'
  return searchPlugins(plugins.value, searchText.value, pluginDocs.value).filter(
    (plugin) =>
      (!selectedAuthor.value || plugin.author.name === selectedAuthor.value) &&
      selectedTags.value.every((tag) =>
        plugin.tags.some((t) => t === tag || t === `${tag}${langSuffix}`),
      ),
  )
})

const filteredPlugins = computed(() => {
  const filtered = matchingPlugins.value.filter(
    (plugin) => !zotero.value || plugin.zoteroVersions.includes(zotero.value),
  )

  // 排序
  if (sortBy.value === 'name') {
    return filtered.sort((a, b) => a.name.localeCompare(b.name))
  } else if (sortBy.value === 'stars') {
    return filtered.sort((a, b) => b.stars - a.stars)
  } else if (sortBy.value === 'author') {
    return filtered.sort((a, b) => a.author.name.localeCompare(b.author.name))
  } else if (sortBy.value === 'lastUpdated') {
    return filtered.sort((a, b) => {
      const aLatest = a.lastUpdated ? +new Date(a.lastUpdated) : 0
      const bLatest = b.lastUpdated ? +new Date(b.lastUpdated) : 0
      return bLatest - aLatest
    })
  }
  return filtered
})

const authors = computed(() => {
  return [...new Set(plugins.value.map((plugin) => plugin.author.name))].sort()
})

// 打开 `#plugin=<repo>` 旧分享链接时自动跳转到对应插件详情页
watch(
  pluginParam,
  (repo) => {
    if (!repo || import.meta.env.SSR) return
    const plugin = plugins.value.find((p) => p.repo.toLowerCase() === repo.toLowerCase())
    delete query.plugin
    if (plugin) {
      const prefix = lang.value.startsWith('en') ? '/en/plugins' : '/plugins'
      router.go(`${prefix}/${plugin.repo}`)
    }
  },
  { immediate: true },
)

function setAuthorFilter(author: string) {
  selectedAuthor.value = author
}

function clearAuthorFilter() {
  selectedAuthor.value = ''
}

const hasFilters = computed(
  () =>
    !!searchText.value.trim() ||
    !!selectedAuthor.value ||
    selectedTags.value.length > 0 ||
    (!!zotero.value && zotero.value !== defaultZoteroVersion),
)

function clearFilters() {
  delete query.search
  delete query.author
  delete query.tags
  zotero.value = ''
}
</script>

<template>
  <div :id="pluginStoreElementId" hidden aria-hidden="true" v-html="pluginStoreRaw"></div>
  <MarketToolBar>
    <!-- Zotero 版本筛选 -->
    <el-select
      v-model="zotero"
      :placeholder="locale.zoteroVersion"
      :aria-label="locale.zoteroVersion"
      :empty-values="[null, undefined]"
      size="large"
    >
      <template #prefix>
        <el-icon>
          <i-ep-filter />
        </el-icon>
      </template>
      <el-option :label="locale.zoteroAll" value="" />
      <el-option v-for="v in allSupportedZotero" :key="v" :label="`Zotero ${v}`" :value="v" />
    </el-select>

    <!-- 排序 -->
    <el-select
      v-model="sortBy"
      :placeholder="locale.sortBy"
      :aria-label="locale.sortBy"
      size="large"
    >
      <template #prefix>
        <el-icon>
          <i-ep-sort />
        </el-icon>
      </template>
      <el-option :label="locale.sortByStars" value="stars" />
      <el-option :label="locale.sortByName" value="name" />
      <el-option :label="locale.sortByAuthor" value="author" />
      <el-option :label="locale.sortByLastUpdated" value="lastUpdated" />
    </el-select>

    <!-- 作者筛选 -->
    <el-select
      v-model="selectedAuthor"
      :placeholder="locale.author"
      :aria-label="locale.author"
      value-on-clear=""
      size="large"
      filterable
      clearable
    >
      <template #prefix>
        <el-icon>
          <i-ep-user />
        </el-icon>
      </template>
      <el-option key="all" :label="locale.authorAll" value="" />
      <el-option v-for="author in authors" :key="author" :label="author" :value="author" />
    </el-select>

    <!-- 搜索 -->
    <MarketSearch v-model="searchText" :placeholder="locale.searchPlaceholder" />
  </MarketToolBar>

  <!-- 标签筛选 -->
  <MarketTagsFilter v-model="selectedTags" :tags="allTags" />

  <div class="plugin-results">
    <el-text role="status" aria-live="polite">{{
      locale.resultCount.replace('{count}', String(filteredPlugins.length))
    }}</el-text>
    <el-button v-if="hasFilters" text type="primary" @click="clearFilters">{{
      locale.clearFilters
    }}</el-button>
  </div>

  <!-- 作者信息卡片 -->
  <PluginAuthorCard
    v-if="selectedAuthor"
    :author-name="selectedAuthor"
    :plugins="filteredPlugins"
    @clear="clearAuthorFilter"
  />

  <!-- 插件卡片列表 -->
  <el-row class="plugin-grid">
    <el-col
      v-for="plugin in filteredPlugins"
      :key="plugin.repo"
      :xs="24"
      :sm="12"
      :md="8"
      :lg="6"
      :xl="4"
    >
      <PluginCard
        :plugin="plugin"
        :show-last-updated="sortBy === 'lastUpdated'"
        :zotero-version="zotero"
        :doc-url="getPluginDocUrl(plugin.repo, pluginDocs)"
        @filter-by-author="setAuthorFilter"
      />
    </el-col>
  </el-row>

  <!-- 空状态 -->
  <el-empty v-if="filteredPlugins.length === 0" :description="locale.noMatchingPlugins">
    <p>
      <el-text type="info">{{ locale.searchHelp }}</el-text>
    </p>
    <el-button v-if="zotero && matchingPlugins.length" type="primary" @click="zotero = ''">
      {{ locale.searchAllVersions.replace('{count}', String(matchingPlugins.length)) }}
    </el-button>
  </el-empty>

  <div class="plugin-list-footer">
    <p>
      <el-text>
        {{ locale.zoteroGroup }}
        {{ locale.zoteroGroupNumbers }}
      </el-text>
    </p>
    <p>
      <el-text>
        {{ locale.feedback }}
        <el-link type="primary" href="https://www.kdocs.cn/wo/sl/v14cwJXX">
          {{ locale.fillForm }}
        </el-link>
        /
        <el-link type="primary" href="https://github.com/zotero-chinese/zotero-plugins/issues">
          {{ locale.issueOnGithub }}
        </el-link>
        。
      </el-text>
    </p>
  </div>
</template>

<style scoped>
.plugin-grid :deep(.el-col) {
  display: flex;
}

.plugin-results {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin: 0.5rem;
}

.plugin-list-footer {
  text-align: center;
  padding-top: 2rem;
  height: 100%;
}
</style>
