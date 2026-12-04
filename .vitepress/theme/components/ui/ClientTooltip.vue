<script setup lang="ts">
import { onMounted, ref } from 'vue'

withDefaults(
  defineProps<{
    content?: string
    placement?: 'top' | 'bottom' | 'left' | 'right'
    effect?: 'dark' | 'light'
  }>(),
  {
    content: '',
    placement: 'top',
    effect: 'dark',
  },
)

const isMounted = ref(false)
onMounted(() => {
  isMounted.value = true
})
</script>

<template>
  <el-tooltip
    v-if="isMounted && content"
    :effect="effect"
    :content="content"
    :placement="placement"
  >
    <slot />
  </el-tooltip>
  <span v-else class="client-tooltip-ssr" :title="content">
    <slot />
  </span>
</template>

<style scoped>
.client-tooltip-ssr {
  display: contents;
}
</style>
