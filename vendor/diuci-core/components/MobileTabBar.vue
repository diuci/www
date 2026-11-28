<script setup lang="ts">
import { computed } from 'vue'
import sites from '../config/sites.json'
import { ICON_PATHS } from '../config/icons.mjs'

const props = withDefaults(defineProps<{ currentSite?: string }>(), { currentSite: 'home' })
const tabs = computed(() => sites.sites.map(site => ({ ...site, paths: ICON_PATHS[site.icon] || [] })))
</script>

<template>
  <nav class="dc-tabbar" aria-label="快捷导航">
    <a v-for="site in tabs" :key="site.id" class="dc-tab" :class="{ on: site.id === currentSite }" :href="site.href" :aria-current="site.id === currentSite ? 'page' : undefined">
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path v-for="(d, index) in site.paths" :key="index" :d="d" /></svg>
      <span class="tx">{{ site.shortLabel }}</span>
    </a>
  </nav>
</template>
