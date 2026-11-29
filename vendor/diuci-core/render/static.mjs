import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { ICON_PATHS } from '../config/icons.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SITES = JSON.parse(readFileSync(path.join(ROOT, 'config', 'sites.json'), 'utf8'))

export function getSites() {
  return SITES.sites
}

export function getSite(id) {
  const site = SITES.sites.find(item => item.id === id)
  if (!site) throw new Error(`未知站点：${id}`)
  return site
}

function icon(name) {
  return (ICON_PATHS[name] || []).map(d => `<path d="${d}"/>`).join('')
}

function themeIcon() {
  return '<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.4v2.1M12 19.5v2.1M2.4 12h2.1M19.5 12h2.1M5.2 5.2l1.5 1.5M17.3 17.3l1.5 1.5M18.8 5.2l-1.5 1.5M6.7 17.3l-1.5 1.5"/></svg><svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.3A8.6 8.6 0 0 1 9.7 3.5a8.6 8.6 0 1 0 10.8 10.8z"/></svg>'
}

export function renderHeader({ currentSite = 'home' } = {}) {
  const current = getSite(currentSite)
  const links = getSites().map(site => `<a href="${site.href}"${site.id === currentSite ? ' class="on" aria-current="page"' : ''}>${site.label}</a>`).join('')
  const menu = getSites().map(site => `<a href="${site.href}"${site.id === currentSite ? ' class="on" aria-current="page"' : ''}>${site.label}</a>`).join('')
  return `<nav class="dc-nav" aria-label="全站导航">
  <div class="dc-nav-in">
    <a class="dc-brand" href="${current.href}">
      <span class="dc-seal">${current.seal}</span>
      <span class="dc-brand-tx"><span class="dc-brand-t">${current.brandName}</span><span class="dc-brand-s">${current.brandSub}</span></span>
    </a>
    <div class="dc-nav-links" aria-label="全部站点">${links}</div>
    <form class="dc-global-search" action="${SITES.searchUrl}" method="get" role="search">
      <input type="search" name="q" placeholder="全站搜一搜" aria-label="全站搜索" autocomplete="off">
      <button type="submit" aria-label="提交全站搜索" title="全站搜索"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 21l-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0"/></svg></button>
    </form>
    <button class="dc-menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-label="全部站点"><svg class="i-bars" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.8h16M4 12h16M4 17.2h16"/></svg><svg class="i-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <button class="dc-theme-btn" id="themeBtn" type="button" aria-label="切换深色模式" title="切换深色模式">${themeIcon()}</button>
  </div>
  <nav class="dc-menu" id="dcMenu" hidden aria-label="全部站点"><div class="dc-menu-in">${menu}</div></nav>
</nav>`
}

export function renderFooter() {
  const links = getSites().map(site => `<a href="${site.href}">${site.label}</a>`).join('')
  return `<footer class="dc-foot">
  <div class="dc-foot-in">
    <div class="dc-foot-l">${SITES.footerText}</div>
    <nav aria-label="全部站点">${links}<a href="${SITES.legalUrl}">${SITES.legalLabel}</a></nav>
  </div>
</footer>`
}

export function renderTabBar({ currentSite = 'home' } = {}) {
  const tabs = getSites().map(site => `<a class="dc-tab${site.id === currentSite ? ' on' : ''}" href="${site.href}"${site.id === currentSite ? ' aria-current="page"' : ''}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${icon(site.icon)}</svg><span class="tx">${site.shortLabel}</span></a>`).join('')
  return `<nav class="dc-tabbar" aria-label="快捷导航">${tabs}</nav>`
}
