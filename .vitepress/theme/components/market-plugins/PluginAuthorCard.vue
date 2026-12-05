<script setup lang="ts">
import type { PluginInfo } from '@node/market-plugins/data/plugin-data'
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import { computed } from 'vue'

const props = defineProps<{
  authorName: string
  plugins: Array<PluginInfo>
}>()

defineEmits(['clear'])

const locale = usePluginLocale()

const selectedAuthorInfo = computed(() => {
  return props.plugins.find((plugin) => plugin.author.name === props.authorName)?.author
})

const pluginCount = computed(() => props.plugins.length)
const totalStars = computed(() => props.plugins.reduce((sum, plugin) => sum + plugin.stars, 0))
</script>

<template>
  <el-card v-if="selectedAuthorInfo" class="author-card" shadow="hover">
    <div class="card-content">
      <el-button
        class="close-btn"
        size="small"
        type="danger"
        circle
        :aria-label="locale.clearAuthorFilter"
        :title="locale.clearAuthorFilter"
        @click="$emit('clear')"
      >
        <el-icon><i-ep-close-bold /></el-icon>
      </el-button>

      <div class="basic-info">
        <div class="avatar">
          <el-avatar :src="selectedAuthorInfo.avatar" :size="50" shape="square" fit="fill">
            {{ selectedAuthorInfo.name.slice(0, 1).toUpperCase() }}
          </el-avatar>
        </div>

        <div class="info">
          <h3>{{ selectedAuthorInfo.name }}</h3>
          <el-link :href="selectedAuthorInfo.url" target="_blank" rel="noopener" type="primary">
            {{ locale.authorHomepage }}
          </el-link>
        </div>
      </div>

      <div class="statistic">
        <el-statistic :title="locale.publishedPlugins" :value="pluginCount" />

        <el-statistic :title="locale.receivedStars" :value="totalStars" />
      </div>

      <div class="watermark">
        {{ selectedAuthorInfo.name }}
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.card-content {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 2rem;
}

.close-btn {
  position: absolute;
  top: 1rem;
  right: 0.5rem;
  z-index: 10;
}

.basic-info {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.info h3 {
  margin: 0;
  font-size: 1.2rem;
}

.info .el-link {
  margin-top: 0.5rem;
}

.statistic {
  display: flex;
  gap: 2rem;
}

.el-statistic {
  --el-statistic-content-font-size: 28px;
}

.watermark {
  position: absolute;
  top: 50%;
  right: 4rem;
  transform: translateY(-50%);
  font-family: 'French Script MT', 'Apple Chancery', 'Lucida Calligraphy', cursive;
  font-size: 3rem;
  font-style: italic;
  color: var(--vp-c-text-3);
  pointer-events: none;
  user-select: none;
}

@media (max-width: 768px) {
  .card-content {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .watermark {
    display: none;
  }
}
</style>
