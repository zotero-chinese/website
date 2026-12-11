<script setup lang="ts">
import type { PluginDisclosure } from '@shared/plugin-types'
import { usePluginLocale } from '@theme/composables/usePluginLocale'
import { onKeyStroke } from '@vueuse/core'
import { computed, ref } from 'vue'

const props = defineProps<{ disclosure: PluginDisclosure }>()
const locale = usePluginLocale()
const pricing = computed(() =>
  props.disclosure.pricing.map((model) => locale.value.pricingModels[model]).join(' / '),
)
const source = computed(() => locale.value.sourceStatuses[props.disclosure.openSource])
const visible = ref(false)
const touch = ref(false)

function onBlur() {
  visible.value = false
  touch.value = false
}

onKeyStroke('Escape', () => (visible.value = false), {
  target: () => (visible.value ? window : null),
})
</script>

<template>
  <el-tooltip
    v-model:visible="visible"
    :trigger="touch ? 'click' : ['hover', 'focus']"
    effect="light"
    placement="top-start"
  >
    <button
      class="disclosure-summary"
      type="button"
      @pointerenter="touch = $event.pointerType === 'touch'"
      @blur="onBlur"
    >
      {{ pricing }} · {{ source }}
    </button>
    <template #content>
      <dl class="disclosure-details">
        <dt>{{ locale.pricingLabel }}</dt>
        <dd>{{ pricing }}</dd>
        <dt>{{ locale.openSourceLabel }}</dt>
        <dd>{{ source }}</dd>
        <dt>{{ locale.pricingNotesLabel }}</dt>
        <dd>{{ disclosure.pricingNotes }}</dd>
      </dl>
    </template>
  </el-tooltip>
</template>

<style scoped>
.disclosure-summary {
  max-width: 100%;
  min-height: 28px;
  color: var(--vp-c-brand-1);
  font-size: var(--el-font-size-small);
  line-height: 1.5;
  text-align: start;
  cursor: pointer;
}
.disclosure-summary:hover,
.disclosure-summary:focus-visible {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.disclosure-details {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 4px 12px;
  max-width: min(21rem, calc(100vw - 3rem));
  margin: 0;
  line-height: 1.6;
}
.disclosure-details dt {
  font-weight: 600;
}
.disclosure-details dd {
  margin: 0;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
</style>
