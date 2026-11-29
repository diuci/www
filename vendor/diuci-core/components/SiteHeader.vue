<script setup lang="ts">
import { computed, onMounted } from 'vue'
import sites from '../config/sites.json'
import { mountChrome } from '../runtime/navigation.mjs'

const props = withDefaults(defineProps<{ currentSite?: string }>(), { currentSite: 'home' })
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
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 21l-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0" /></svg>
        </button>
      </form>
      <button id="menuBtn" class="dc-menu-btn" type="button" aria-expanded="false" aria-label="全部站点">
        <svg class="i-bars" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.8h16M4 12h16M4 18h16" /></svg>
        <svg class="i-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      <button id="themeBtn" class="dc-theme-btn" type="button" aria-label="切换深色模式" title="切换深色模式">
        <svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.4v2.1M12 19.5v2.1M2.4 12h2.1M19.5 12h2.1M5.2 5.2l1.5 1.5M17.3 17.3l1.5 1.5M18.8 5.2l-1.5-1.5M6.7 18.3l-1.5-1.5" /></svg>
        <svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.3A8.6 8.6 0 0 1 9.7 3.5a8.6 8.6 0 1 0 10.8 10.8z" /></svg>
      </button>
    </div>
    <nav id="dcMenu" class="dc-menu" hidden aria-label="全部站点">
      <div class="dc-menu-in">
        <a v-for="site in sites.sites" :key="site.id" :href="site.href" :class="{ on: site.id === currentSite }" :aria-current="site.id === currentSite ? 'page' : undefined">{{ site.label }}</a>
      </div>
    </nav>
  </nav>
</template>
