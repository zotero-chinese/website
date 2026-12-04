import type { PluginLocaleData } from '@theme/locales/plugin-market'
import type { ComputedRef } from 'vue'
import { getPluginLocale } from '@theme/locales/plugin-market'
import { useData } from 'vitepress'
import { computed } from 'vue'

export function usePluginLocale(): ComputedRef<PluginLocaleData> {
  const { lang } = useData()

  return computed(() => {
    return getPluginLocale(lang.value)
  })
}
