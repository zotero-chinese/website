/**
 * 插件下载数据（按需加载）。
 *
 * 完整插件数据（含全部版本与各镜像下载地址）由构建期脚本
 * 按仓库生成到 `public/plugin-data/<repo>.json`，此处按需 fetch。
 *
 * 供下载抽屉（PluginDownloadModal）与插件文档头部（PluginDocHeader）共用。
 */
import { ref, watch, type Ref } from 'vue'
import type { PluginFullInfo, ReleaseInfo } from '@node/market-plugins/data/plugins.data'
import {
  buildCommunityDownloadUrl,
  buildPluginDownloadUrls,
} from '@node/market-plugins/data/plugin-utils.ts'

export { buildCommunityDownloadUrl, buildPluginDownloadUrls }

export function usePluginDownloads(repo: Ref<string | undefined>) {
  // 完整插件数据（含全部版本与下载信息）
  const full = ref<PluginFullInfo | null>(null)
  const loading = ref(false)
  const failed = ref(false)
  const retryAttempt = ref(0)

  if (!import.meta.env.SSR) {
    watch(
      [repo, retryAttempt],
      async ([r], _previous, onCleanup) => {
        full.value = null
        loading.value = Boolean(r)
        failed.value = false
        if (!r) return

        const controller = new AbortController()
        onCleanup(() => controller.abort())
        try {
          const response = await fetch(`${import.meta.env.BASE_URL}plugin-data/${r}.json`, {
            signal: controller.signal,
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const plugin = (await response.json()) as PluginFullInfo
          if (!controller.signal.aborted) full.value = plugin
        } catch {
          if (!controller.signal.aborted) failed.value = true
        } finally {
          if (!controller.signal.aborted) loading.value = false
        }
      },
      // 组件可能由 v-if 创建（创建时 repo 已就绪），需立即执行首次加载
      { immediate: true },
    )
  }

  function buildXpiDownloadUrl(release: ReleaseInfo): Record<string, string> {
    return buildPluginDownloadUrls(repo.value, release)
  }

  function retry() {
    retryAttempt.value++
  }

  return { full, loading, failed, retry, buildXpiDownloadUrl }
}
