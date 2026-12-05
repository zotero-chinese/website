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
    <ul>
      <li>{{ locale.downloadTips1 }}</li>
      <li>{{ locale.downloadTips2 }}</li>
      <li>{{ locale.downloadTips3 }}</li>
      <li class="compat-warning">
        {{ locale.downloadWarning }}
        <a href="/user-guide/plugins/about-plugin">{{ locale.compatibilityWarning }}</a
        >{{ sentenceEnd }}
      </li>
    </ul>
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
