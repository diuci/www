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

export function getGroups() {
  return SITES.groups
}

export function getBrand() {
  return SITES.brand
}

export function getTabs() {
  const home = getSite('home')
  return [
    { id: 'home', label: home.shortLabel, href: home.href, icon: home.icon },
    ...getGroups().map(group => ({
      id: group.id,
      label: group.label,
      href: group.sites.length === 1 ? getSite(group.sites[0]).href : group.hub,
      icon: group.icon
    }))
  ]
}

export function getActiveTab(currentSite = 'home') {
  if (currentSite === 'home') return 'home'
  const group = getGroups().find(item => item.sites.includes(currentSite))
  return group ? group.id : 'home'
}

function icon(name) {
  return (ICON_PATHS[name] || []).map(d => `<path d="${d}"/>`).join('')
}

function themeIcon() {
  return `<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="${CHROME_ICONS.sun}"/></svg><svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.moon}"/></svg>`
}

function siteMarkup(site, currentSite, className = '') {
  const on = site.id === currentSite
  const cls = className ? ` class="${className}${on ? ' on' : ''}"` : (on ? ' class="on"' : '')
  return `<a${cls} href="${site.href}"${on ? ' aria-current="page"' : ''}>${site.label}</a>`
}

export function renderHeader({ currentSite = 'home' } = {}) {
  const current = getSite(currentSite)
  const home = getSite('home')
  const desktopHome = siteMarkup(home, currentSite)
  const desktopGroups = getGroups().map(group => {
    const btnOn = group.sites.includes(currentSite) ? ' on' : ''
    const items = group.sites.map(id => siteMarkup(getSite(id), currentSite, 'dc-nav-site')).join('')
    return `<div class="dc-nav-group">
        <button type="button" class="dc-nav-gbtn${btnOn}" aria-expanded="false" aria-haspopup="true" aria-controls="dcNav-${group.id}">${group.label}<svg class="dc-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.caret}"/></svg></button>
        <div class="dc-nav-panel" id="dcNav-${group.id}" hidden>
          <a class="dc-nav-hub" href="${group.hub}"><span><b>${group.label}</b> · ${group.blurb}</span><i>看全部 →</i></a>${items}
        </div>
      </div>`
  }).join('\n      ')
  const mobileHome = siteMarkup(home, currentSite, 'dc-menu-home')
  const mobileGroups = getGroups().map(group => {
    const items = group.sites.map(id => siteMarkup(getSite(id), currentSite)).join('')
    return `<section class="dc-menu-group" aria-label="${group.label} · ${group.blurb}">
        <a class="dc-menu-ghead" href="${group.hub}"><b>${group.label}</b><span>${group.blurb}</span></a>
        <div class="dc-menu-links">${items}</div>
      </section>`
  }).join('\n      ')
  return `<nav class="dc-nav" aria-label="全站导航">
  <div class="dc-nav-in">
    <a class="dc-brand" href="${current.href}">
      <span class="dc-seal">${current.seal}</span>
      <span class="dc-brand-tx"><span class="dc-brand-t">${current.brandName}</span><span class="dc-brand-s">${current.brandSub}</span></span>
    </a>
    <div class="dc-nav-links" aria-label="全部站点">
      ${desktopHome}
      ${desktopGroups}
    </div>
    <form class="dc-global-search" action="${SITES.searchUrl}" method="get" role="search">
      <input type="search" name="q" placeholder="全站搜一搜" aria-label="全站搜索" autocomplete="off">
      <button type="submit" aria-label="提交全站搜索" title="全站搜索"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.search}"/></svg></button>
    </form>
    <button class="dc-menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-label="全部站点"><svg class="i-bars" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.bars}"/></svg><svg class="i-x" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.x}"/></svg></button>
    <button class="dc-theme-btn" id="themeBtn" type="button" aria-label="切换深色模式" title="切换深色模式">${themeIcon()}</button>
  </div>
  <nav class="dc-menu" id="dcMenu" hidden aria-label="全部站点"><div class="dc-menu-in">
      ${mobileHome}
      ${mobileGroups}
  </div></nav>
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

export function renderTabBar({ currentSite = 'home', activeTab = '' } = {}) {
  const active = activeTab || getActiveTab(currentSite)
  const tabs = getTabs().map(tab => `<a class="dc-tab${tab.id === active ? ' on' : ''}" href="${tab.href}"${tab.id === active ? ' aria-current="page"' : ''}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${icon(tab.icon)}</svg><span class="tx">${tab.label}</span></a>`).join('')
  return `<nav class="dc-tabbar" aria-label="快捷导航">${tabs}</nav>`
}