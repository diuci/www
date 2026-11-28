<script setup lang="ts">
import sites from '../config/sites.json'

withDefaults(defineProps<{ currentSite?: string; leftHtml?: string }>(), { currentSite: 'home', leftHtml: '' })
</script>

<template>
  <footer class="dc-foot">
    <div class="dc-foot-in">
      <div class="dc-foot-l" v-html="leftHtml" />
      <nav aria-label="全部站点">
        <a v-for="site in sites.sites" :key="site.id" :href="site.href" :aria-current="site.id === currentSite ? 'page' : undefined">{{ site.label }}</a>
        <a href="https://k12.diuci.com/legal">版权与免责</a>
        <a :href="`mailto:${sites.email}`">{{ sites.email }}</a>
      </nav>
    </div>
  </footer>
</template>
