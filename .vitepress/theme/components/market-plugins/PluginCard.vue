<script setup lang="ts">
import type { PluginInfo } from '@shared/plugin-types'
import type { PluginTag } from '@theme/locales/plugin-tags'
import { getPluginDocUrl } from './plugin-docs'
import { getPluginTags } from '@theme/locales/plugin-tags'
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import { useTimeAgoIntl } from '@vueuse/core'
import { useData, useRouter } from 'vitepress'
import { computed } from 'vue'
import { getPluginDescription, getPluginDisplayName } from './plugin-utils'
import DownloadIcon from '../icons/DownloadIcon.vue'
import GitHubIcon from '../icons/GitHubIcon.vue'
import ShareIcon from '../icons/ShareIcon.vue'
import PluginDisclosure from './PluginDisclosure.vue'

const props = defineProps<{
  plugin: PluginInfo
  /** 是否显示最后更新时间（仅在按更新时间排序时） */
  showLastUpdated?: boolean
  /** 列表页当前筛选的 Zotero 版本（透传到详情页自动选中） */
  zoteroVersion?: string
}>()

const emits = defineEmits(['filterByAuthor'])

const locale = usePluginLocale()
const { lang } = useData()
const router = useRouter()
const allTags = computed(() => getPluginTags(lang.value))
const displayName = computed(() => getPluginDisplayName(props.plugin, lang.value))
const description = computed(() => getPluginDescription(props.plugin, lang.value))
// 相对时间（如“3 天前”），基于 Intl.RelativeTimeFormat，随语言切换
const lastUpdatedText = useTimeAgoIntl(() => props.plugin.lastUpdated || Date.now(), {
  get locale() {
    return lang.value
  },
})
const releaseLabel = computed(() =>
  props.plugin.lastUpdated
    ? `${locale.value.releaseUpdatedAt} ${new Date(props.plugin.lastUpdated).toLocaleString(lang.value)}`
    : undefined,
)

function filterByAuthor() {
  emits('filterByAuthor', props.plugin.author.name)
}

const detailUrl = computed(() =>
  lang.value.startsWith('en')
    ? `/en/plugins/${props.plugin.repo}`
    : `/plugins/${props.plugin.repo}`,
)

const downloadUrl = computed(() => {
  const query = props.zoteroVersion ? `?zotero=${encodeURIComponent(props.zoteroVersion)}` : ''
  return `${detailUrl.value}${query}#downloads`
})

function openDetail(event: MouseEvent) {
  if (window.getSelection()?.toString()) return
  const target = event.target as HTMLElement | null
  if (target?.closest('a, button')) return
  router.go(detailUrl.value)
}

async function copyLink() {
  const link = `${window.location.origin}${detailUrl.value}`

  try {
    await navigator.clipboard.writeText(link)
    ElMessage.success(locale.value.copySucessfully)
  } catch {
    ElMessage.error(locale.value.copyFailed)
  }
}

// 插件介绍文档入口（有对应文档时显示，zh/en 列表通用，文档为中文）
const docUrl = computed(() => getPluginDocUrl(props.plugin.repo))
</script>

<template>
  <el-card class="plugin-card" shadow="hover" @click="openDetail">
    <template #header>
      <div class="card-header">
        <a
          :href="detailUrl"
          class="plugin-title-link"
          :title="
            displayName !== props.plugin.name
              ? `${displayName}（${props.plugin.name}）`
              : displayName
          "
        >
          <el-text tag="b" size="large">{{ displayName }}</el-text>
          <el-text
            v-if="displayName !== props.plugin.name"
            class="original-name"
            size="small"
            type="info"
          >
            （{{ props.plugin.name }}）
          </el-text>
        </a>
      </div>
    </template>

    <el-space>
      <el-tooltip
        class="box-item"
        effect="dark"
        :content="locale.viewAuthorPlugins"
        placement="bottom"
      >
        <el-text>
          <el-icon>
            <i-ep-avatar />
          </el-icon>
          <el-button
            link
            :aria-label="locale.viewAuthorPlugins + ' · ' + props.plugin.author.name"
            @click="filterByAuthor"
          >
            {{ props.plugin.author.name }}
          </el-button>
        </el-text>
      </el-tooltip>

      <el-tooltip class="box-item" effect="dark" :content="locale.pluginStars" placement="bottom">
        <el-text>
          <el-icon>
            <i-ep-star-filled />
          </el-icon>
          <span>{{ props.plugin.stars }}</span>
        </el-text>
      </el-tooltip>

      <el-tooltip
        v-if="props.showLastUpdated && props.plugin.lastUpdated"
        class="box-item"
        effect="dark"
        :content="releaseLabel"
        placement="bottom"
      >
        <el-text>
          <el-icon>
            <i-ep-clock />
          </el-icon>
          <time :datetime="props.plugin.lastUpdated">{{ lastUpdatedText }}</time>
        </el-text>
      </el-tooltip>
    </el-space>

    <p class="desc">
      <el-text line-clamp="5">
        {{ description }}
      </el-text>
    </p>
    <PluginDisclosure v-if="plugin.disclosure" :disclosure="plugin.disclosure" />
    <div class="tags">
      <el-tag
        v-for="tag in props.plugin.tags"
        :key="tag"
        :type="tag.startsWith('favorite') ? 'success' : 'info'"
      >
        <el-tooltip
          class="box-item"
          effect="dark"
          :content="
            allTags.find((t: PluginTag) => t.value === tag.replace(/_zh|_en/, ''))?.description
          "
          placement="bottom"
        >
          {{ allTags.find((t: PluginTag) => t.value === tag.replace(/_zh|_en/, ''))?.label }}
        </el-tooltip>
      </el-tag>
    </div>

    <template #footer>
      <div class="footer_left">
        <el-button
          tag="a"
          :href="downloadUrl"
          type="primary"
          :icon="DownloadIcon"
          :auto-insert-space="true"
        >
          {{ locale.download }}
        </el-button>

        <el-button v-if="docUrl" tag="a" :href="docUrl" :aria-label="locale.docs">
          <el-icon><i-ep-document /></el-icon>
          <span class="docs-label">{{ locale.docs }}</span>
        </el-button>
      </div>

      <div class="footer_right">
        <el-tooltip :content="locale.visitHomepage">
          <el-button
            tag="a"
            :href="`https://github.com/${props.plugin.repo}#readme`"
            target="_blank"
            rel="noopener"
            :aria-label="locale.visitHomepage"
          >
            <el-icon><GitHubIcon /></el-icon>
          </el-button>
        </el-tooltip>

        <el-tooltip :content="locale.copyShareLink">
          <el-button :aria-label="locale.copyShareLink" @click="copyLink">
            <el-icon><ShareIcon /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </template>
  </el-card>
</template>

<style scoped>
.plugin-card {
  width: 100%;
  height: calc(100% - 1rem);
  display: flex;
  flex-direction: column;
  container-type: inline-size;
  cursor: pointer;
}

:deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.tags {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.plugin-title-link {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-decoration: none;
  color: inherit;
}

.plugin-title-link:hover :deep(.el-text) {
  color: var(--vp-c-brand-1);
}

.original-name {
  display: inline;
}

.desc {
  height: 100px;
}

.desc span {
  line-height: 20px;
  overflow-wrap: anywhere;
}

:deep(.el-card__footer) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 12px;
}

.footer_left,
.footer_right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 6px;
}

.footer_left .el-button,
.footer_right .el-button {
  margin-left: 0;
}

.footer_right .el-button {
  width: 32px;
  padding: 0;
}

.docs-label {
  margin-left: 4px;
}

@container (max-width: 280px) {
  .footer_left .el-button {
    padding-inline: 6px;
  }

  .footer_left :deep(.el-icon) {
    display: none;
  }

  .docs-label {
    margin-left: 0;
  }
}
</style>
