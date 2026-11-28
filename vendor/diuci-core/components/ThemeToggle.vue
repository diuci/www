<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { currentTheme, initTheme, toggleTheme } from '../runtime/theme.mjs'

const dark = ref(false)
const label = computed(() => dark.value ? '切换浅色模式' : '切换深色模式')

function sync() {
  dark.value = currentTheme() === 'dark'
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = dark.value ? '#17140f' : '#f4ede0'
}

onMounted(() => {
  initTheme()
  sync()
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  media.addEventListener?.('change', () => {
    const hasCookie = document.cookie.split(';').some(item => item.trim().startsWith('dc-theme='))
    if (!hasCookie) {
      initTheme()
      sync()
    }
  })
})

function onClick() {
  toggleTheme()
  sync()
}
</script>

<template>
  <button class="dc-theme-btn" type="button" :aria-label="label" :title="label" @click="onClick">
    <svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.4v2.1M12 19.5v2.1M2.4 12h2.1M19.5 12h2.1M5.2 5.2l1.5 1.5M17.3 17.3l1.5 1.5M18.8 5.2l-1.5 1.5M6.7 17.3l-1.5 1.5" /></svg>
    <svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.3A8.6 8.6 0 0 1 9.7 3.5a8.6 8.6 0 1 0 10.8 10.8z" /></svg>
  </button>
</template>
