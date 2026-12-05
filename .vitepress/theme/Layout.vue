<script setup lang="ts">
import { inBrowser, useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { watchEffect } from 'vue'

import Banner from './components/layout/Banner.vue'
import DocFooter from './components/layout/DocFooter.vue'
import GitInfo from './components/git/GitInfo.vue'
import Giscus from './components/layout/Giscus.vue'

import { useLanguageNotification } from './composables/useLanguageNotification.ts'
import { useAnchorScrollStabilizer } from './composables/useAnchorScrollStabilizer.ts'

useLanguageNotification()
useAnchorScrollStabilizer()

// https://vitepress.dev/guide/extending-default-theme#layout-slots
const { Layout } = DefaultTheme

const { lang } = useData()
// https://vitepress.dev/zh/guide/i18n#separate-directory-for-each-locale
watchEffect(() => {
  if (inBrowser) {
    document.cookie = `nf_lang=${lang.value}; expires=Mon, 1 Jan 2030 00:00:00 UTC; path=/`
  }
})
</script>

<template>
  <Layout>
    <template #layout-top>
      <Banner />
    </template>

    <template #doc-footer-before>
      <GitInfo />
      <DocFooter />
    </template>

    <template #doc-after>
      <Giscus />
    </template>

    <template #home-features-after>
      <!-- <HomeSponsors /> -->
    </template>

    <template #aside-ads-before>
      <!-- <AsideSponsors /> -->
    </template>
  </Layout>
</template>
