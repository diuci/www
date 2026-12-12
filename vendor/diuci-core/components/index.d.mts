import type { DefineComponent } from 'vue'

declare const SiteHeader: DefineComponent<{ currentSite?: string }>
declare const SiteFooter: DefineComponent<{ currentSite?: string; leftHtml?: string }>
declare const MobileTabBar: DefineComponent<{ currentSite?: string }>

export { SiteHeader, SiteFooter, MobileTabBar }