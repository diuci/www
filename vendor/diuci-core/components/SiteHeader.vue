<script setup lang="ts">
import { computed, onMounted } from 'vue'
import sites from '../config/sites.json'
import { CHROME_ICONS } from '../config/icons.mjs'
import { mountChrome } from '../runtime/navigation.mjs'

const props = withDefaults(defineProps<{ currentSite?: string }>(), { currentSite: 'home' })
const icons = CHROME_ICONS
const current = computed(() => sites.sites.find(site => site.id === props.currentSite) || sites.sites[0])
let cleanup: (() => void) | undefined
onMounted(() => { cleanup = mountChrome() })
</script>

<template>
  <nav class="dc-nav" aria-label="全站导航">
    <div class="dc-nav-in">
      <a class="dc-brand" :href="current.href">
        <span class="dc-seal">{{ current.seal }}</span>
        <span class="dc-brand-tx"><span class="dc-brand-t">{{ current.brandName }}</span><span class="dc-brand-s">{{ current.brandSub }}</span></span>
      </a>
      <div class="dc-nav-links" aria-label="全部站点">
        <a v-for="site in sites.sites" :key="site.id" :href="site.href" :class="{ on: site.id === currentSite }" :aria-current="site.id === currentSite ? 'page' : undefined">{{ site.label }}</a>
      </div>
      <form class="dc-global-search" :action="sites.searchUrl" method="get" role="search">
        <input type="search" name="q" placeholder="全站搜一搜" aria-label="全站搜索" autocomplete="off">
        <button type="submit" aria-label="提交全站搜索" title="全站搜索">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons.search" /></svg>
        </button>
      </form>
      <button id="menuBtn" class="dc-menu-btn" type="button" aria-expanded="false" aria-label="全部站点">
        <svg class="i-bars" viewBox="0 0 24 24" aria-hidden="true"><path :d="icons.bars" /></svg>
        <svg class="i-x" viewBox="0 0 24 24" aria-hidden="true"><path :d="icons.x" /></svg>
      </button>
      <button id="themeBtn" class="dc-theme-btn" type="button" aria-label="切换深色模式" title="切换深色模式">
        <svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path :d="icons.sun" /></svg>
        <svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path :d="icons.moon" /></svg>
      </button>
    </div>
    <nav id="dcMenu" class="dc-menu" hidden aria-label="全部站点">
      <div class="dc-menu-in">
        <a v-for="site in sites.sites" :key="site.id" :href="site.href" :class="{ on: site.id === currentSite }" :aria-current="site.id === currentSite ? 'page' : undefined">{{ site.label }}</a>
      </div>
    </nav>
  </nav>
</template>
