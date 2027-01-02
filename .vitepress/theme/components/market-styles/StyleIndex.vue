<script setup lang="ts">
import type { Ref } from 'vue'

import { useSiteData } from '@theme/composables/useSiteData'
import { getStyleFieldOptions } from '@shared/style-fields'

import MarketSearch from '@theme/components/market/MarketSearch.vue'
import MarketTagsFilter from '@theme/components/market/MarketTagsFilter.vue'
import MarketToolBar from '@theme/components/market/MarketToolbar.vue'

import { syncRef, useUrlSearchParams } from '@vueuse/core'
import { computed, ref, toRef } from 'vue'
import { STYLE_FORMAT_OPTIONS } from './style-format'
import StyleCardWithPop from './StyleCardWithPop.vue'
import StyleCardWithPreview from './StyleCardWithPreview.vue'

const { data: stylesData, raw: stylesRaw, elementId: stylesElementId } = useSiteData('styles')
const styles = computed(() => stylesData.value ?? [])

const allTags = computed(() =>
  [...new Set(styles.value.flatMap((style) => style.tags ?? []))]
    .sort((a, b) => a.localeCompare(b, 'zh'))
    .map((v) => {
      return {
        label: v,
        value: v,
      }
    }),
)

const allFields = computed(() => getStyleFieldOptions(styles.value.flatMap((style) => style.field)))

const query = useUrlSearchParams('hash-params', { removeFalsyValues: true })
const format = toRef(query, 'format', '') as Ref<string>
const field = toRef(query, 'field', '') as Ref<string>
const filter = toRef(query, 'filter', '') as Ref<string>
const searchText = toRef(query, 'search', '') as Ref<string>
const showPreview = ref(false)
const _selectedTags = toRef(query, 'tags', []) as Ref<string | string[]>
const selectedTags = ref([]) as Ref<string[]>
// 将 urlSearchParams.tags 由 string | string[] 转为 string[]
syncRef(_selectedTags, selectedTags, {
  transform: {
    ltr: (left) => [left].flat(),
  },
})

const filtered = computed(() => {
  let filtered = styles.value
  // 搜索
  if (searchText.value !== '') {
    const searchTextLower = searchText.value.toLowerCase()
    filtered = filtered.filter((item) => {
      return (
        item.title.toLowerCase().includes(searchTextLower) ||
        item.summary?.toLowerCase().includes(searchTextLower)
      )
    })
  }

  // 筛选格式
  if (format.value !== '') {
    filtered = filtered.filter((item) => {
      return item.citation_format === format.value
    })
  }

  // 筛选学科
  if (field.value !== '') {
    filtered = filtered.filter((item) => {
      return item.field.includes(field.value)
    })
  }

  // 筛选其他
  if (filter.value !== '') {
    filtered = filtered.filter((item) => {
      if (filter.value === 'export') {
        return item.title.includes('export') || item.title.includes('导出')
      } else if (filter.value === 'thesis') {
        return item.title.includes('学位论文') || item.title.includes('大学')
      }
      return true
    })
  }

  // 筛选标签
  if (selectedTags.value.length !== 0) {
    filtered = filtered.filter((item) => {
      return selectedTags.value.every((tag) => item.tags?.includes(tag as Tag))
    })
  }

  return filtered
})
</script>

<template>
  <div :id="stylesElementId" hidden aria-hidden="true" v-html="stylesRaw"></div>
  <MarketToolBar>
    <!-- 引文格式 -->
    <el-select v-model="format" placeholder="引文格式" size="large">
      <template #prefix>
        <el-icon>
          <i-ep-filter />
        </el-icon>
      </template>
      <el-option label="所有" value="" />
      <el-option
        v-for="item in STYLE_FORMAT_OPTIONS"
        :key="item.value"
        :label="item.label"
        :value="item.value"
      />
    </el-select>

    <!-- 学科分类 -->
    <el-select v-model="field" placeholder="学科分类" size="large">
      <template #prefix>
        <el-icon>
          <i-ep-filter />
        </el-icon>
      </template>
      <el-option label="所有" value="" />
      <el-option
        v-for="_field in allFields"
        :key="_field.value"
        :label="_field.label"
        :value="_field.value"
      />
    </el-select>

    <!-- 工具样式 -->
    <el-select v-model="filter" placeholder="筛选" size="large">
      <template #prefix>
        <el-icon>
          <i-ep-filter />
        </el-icon>
      </template>
      <el-option label="所有" value="" />
      <el-option label="学位论文" value="thesis" />
      <el-option label="工具" value="export" />
    </el-select>

    <!-- 搜索 -->
    <MarketSearch v-model="searchText" placeholder="搜索样式名称..." />

    <!-- 显示预览 -->
    <el-switch
      v-model="showPreview"
      size="large"
      inline-prompt
      active-text="始终显示预览"
      inactive-text="仅在悬浮时显示预览"
    />
  </MarketToolBar>

  <!-- 标签筛选 -->
  <MarketTagsFilter v-model="selectedTags" :tags="allTags" />

  <!-- 列表 -->
  <div class="styles-list vp-doc">
    <p>共加载 {{ filtered.length }} 条样式。</p>
    <ul v-if="!showPreview">
      <li v-for="style in filtered" :key="style.id">
        <StyleCardWithPop :style="style" />
      </li>
    </ul>
    <div v-else>
      <StyleCardWithPreview v-for="style in filtered" :key="style.id" :style="style" />
    </div>
  </div>

  <!-- 空状态 -->
  <el-empty v-if="filtered.length === 0" description="无匹配项" />
</template>

<style scoped>
@media only screen and (min-width: 800px) {
  .styles-list {
    padding: 0 10rem;
  }
}
</style>
