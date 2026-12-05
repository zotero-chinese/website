<script setup lang="ts">
defineProps<{
  /**
   * 标题级别，对应 h1–h6
   * @default 2
   */
  level?: 1 | 2 | 3 | 4 | 5 | 6
  /** 锚点 id，也是永久链接的 hash */
  id: string
  /** 标题纯文本，用作永久链接的 aria-label；需要行内标记时用默认插槽 */
  text: string
}>()
</script>

<template>
  <component :is="`h${level ?? 2}`" :id="id" tabindex="-1">
    <slot>{{ text }}</slot>
    <a class="header-anchor" :href="`#${id}`" :aria-label="`Permalink to “${text}”`" />
  </component>
</template>
