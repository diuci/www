<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import sites from '../config/sites.json'

const props = withDefaults(defineProps<{ currentSite?: string; currentHref?: string }>(), { currentSite: 'home', currentHref: '' })
const open = ref(false)
const onDocument = (event: MouseEvent) => {
  const target = event.target
  if (open.value && target instanceof Element && !target.closest('.dc-menu') && !target.closest('.dc-menu-btn')) open.value = false
}
const onKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape') open.value = false
}
onMounted(() => {
  document.addEventListener('click', onDocument)
  document.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  document.removeEventListener('click', onDocument)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <button class="dc-menu-btn" type="button" aria-label="全部站点" title="全部站点" :aria-expanded="open ? 'true' : 'false'" @click.stop="open = !open">
    <svg class="i-bars" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.8h16M4 12h16M4 17.2h16" /></svg>
    <svg class="i-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
  </button>
  <nav class="dc-menu" :hidden="!open" aria-label="全部站点">
    <div class="dc-menu-in">
      <a v-for="site in sites.sites" :key="site.id" :href="site.id === currentSite && props.currentHref ? props.currentHref : site.href" :class="{ on: site.id === currentSite }" :aria-current="site.id === currentSite ? 'page' : undefined">{{ site.label }}</a>
    </div>
  </nav>
</template>
