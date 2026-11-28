import type { DefineComponent } from 'vue'

declare const SiteHeader: DefineComponent<{ currentSite?: string }>
declare const SiteFooter: DefineComponent<{ currentSite?: string; leftHtml?: string }>
declare const MobileTabBar: DefineComponent<{ currentSite?: string }>
declare const SiteMenu: DefineComponent<{ currentSite?: string; currentHref?: string }>
declare const ThemeToggle: DefineComponent

export { SiteHeader, SiteFooter, MobileTabBar, SiteMenu, ThemeToggle }
