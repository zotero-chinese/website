<script setup lang="ts">
/**
 * 插件文档页末尾的反馈提示，由 wiki 的 md 变换注入到评论区上方。
 *
 * 引导用户去仓库提 Issue——本站评论区的反馈插件作者未必看得到。
 */
import { computed } from 'vue'
import { useData } from 'vitepress'

const { frontmatter } = useData()

const repo = computed<string | undefined>(() => {
  const r = frontmatter.value.plugin
  return typeof r === 'string' && r ? r : undefined
})
const issuesUrl = computed(() => (repo.value ? `https://github.com/${repo.value}/issues/new` : ''))
</script>

<template>
  <div v-if="repo" class="plugin-feedback">
    <div class="custom-block tip">
      <p class="custom-block-title">💬 反馈与建议</p>
      <p>发现 Bug 或有功能建议？本站评论区插件作者不一定能看到，请前往插件仓库提交 Issue：</p>
      <p>
        <el-button tag="a" :href="issuesUrl" target="_blank" rel="noopener">
          前往 {{ repo }} 提交 Issue
        </el-button>
      </p>
    </div>
  </div>
</template>

<style scoped>
.plugin-feedback {
  margin-top: 2rem;
}
</style>
