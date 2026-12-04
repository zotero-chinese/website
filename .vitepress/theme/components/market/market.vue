<script setup lang="ts">
// @ts-expect-error data 是 vitepress 的隐式导出
import { data as _updateTime } from '@node/time.data'
// @ts-expect-error data 是 vitepress 的隐式导出
import { data as _pluginUpdateTime } from '@node/market-plugins/data/update-time.data'

import { usePluginLocale } from '@theme/composables/use-plugin-locale'
import { useData } from 'vitepress'
import { computed, defineAsyncComponent } from 'vue'
import Loading from '../ui/loading.vue'
import MarketHero from './market-hero.vue'

const { frontmatter } = useData()
const locale = usePluginLocale()
const isPluginMarket = computed(() => frontmatter.value.type === 'plugin')
const description = computed(() => {
  // if (frontmatter.value.description != null) return frontmatter.value.description
  const timestamp = isPluginMarket.value ? _pluginUpdateTime.lastUpdate : _updateTime
  if (!timestamp) return ''
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  const formatted = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    dateStyle: 'short',
    timeStyle: 'medium',
    hourCycle: 'h23',
  }).format(date)
  return `${locale.value.dataUpdatedAt} ${formatted}`
})

const PluginCards = defineAsyncComponent(() => import('../market-plugins/plugin-cards.vue'))
const PluginCharts = defineAsyncComponent(() => import('../market-plugins/plugin-charts.vue'))
const StyleCards = defineAsyncComponent(() => import('../market-styles/style-cards.vue'))
const TranslatorCards = defineAsyncComponent(() => import('../market-translators/translator-cards.vue'))
const BlogIndex = defineAsyncComponent(() => import('../blog/blog-index.vue'))

function getComponentByType(type: string) {
  switch (type) {
    case 'plugin':
      return PluginCards
    case 'charts':
      return PluginCharts
    case 'csl':
      return StyleCards
    case 'translator':
      return TranslatorCards
    case 'blog':
      return BlogIndex
    default:
      return null
  }
}
</script>

<template>
  <div class="VPPage Market">
    <MarketHero
      :title="frontmatter.title"
      :description="description"
      :actions="frontmatter.actions"
    />
    <main class="MarketMain">
      <!--
        charts（插件排行榜）依赖 Highcharts，无法在 Node 端渲染，保留仅客户端加载；
        其余列表页（插件商店 / CSL 样式 / 转换器 / 博客）的数据在构建期即可取得，
        故改为服务端渲染，使正文出现在初始 HTML 中，供搜索引擎抓取。
      -->
      <ClientOnly v-if="frontmatter.type === 'charts'">
        <Suspense timeout="0">
          <template #default>
            <component :is="getComponentByType(frontmatter.type)" :key="frontmatter.type" />
          </template>
          <template #fallback>
            <Loading />
          </template>
        </Suspense>
      </ClientOnly>
      <Suspense v-else timeout="0">
        <template #default>
          <component :is="getComponentByType(frontmatter.type)" :key="frontmatter.type" />
        </template>
        <template #fallback>
          <Loading />
        </template>
      </Suspense>
    </main>

    <Content />
  </div>
</template>

<style>
.MarketMain {
  padding: 0 2rem 2rem 2rem;
}
</style>
