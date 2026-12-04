<script setup lang="ts">
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import { useData } from 'vitepress'
import { computed } from 'vue'

const locale = usePluginLocale()
const { lang } = useData()
const sentenceEnd = computed(() => (lang.value.startsWith('en') ? '.' : '。'))
</script>

<template>
  <div class="custom-block warning plugin-download-notice">
    <p>{{ locale.downloadTips1 }}</p>
    <p>{{ locale.downloadTips2 }}</p>
    <p>{{ locale.downloadTips3 }}</p>
    <p class="compat-warning">
      {{ locale.downloadWarning }}
      <a href="/user-guide/plugins/about-plugin">{{ locale.compatibilityWarning }}</a
      >{{ sentenceEnd }}
    </p>
  </div>
</template>

<style scoped>
.plugin-download-notice p {
  margin: 0.35rem 0;
}
.compat-warning {
  font-weight: 500;
}
</style>
