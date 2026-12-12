import { createGlobalState, useMounted } from '@vueuse/core'

// 首次水合沿用静态页的筛选值，后续站内跳转可直接读取当前 URL。
export const usePluginPageMounted = createGlobalState(useMounted)
