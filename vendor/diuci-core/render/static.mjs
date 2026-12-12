import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { CHROME_ICONS, ICON_PATHS } from '../config/icons.mjs'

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
  return `<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="${CHROME_ICONS.sun}"/></svg><svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.moon}"/></svg>`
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
      <button type="submit" aria-label="提交全站搜索" title="全站搜索"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.search}"/></svg></button>
    </form>
    <button class="dc-menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-label="全部站点"><svg class="i-bars" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.bars}"/></svg><svg class="i-x" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.x}"/></svg></button>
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
