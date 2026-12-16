import { currentTheme, initTheme, toggleTheme } from './theme.mjs'

export function mountTheme() {
  const root = document.documentElement
  const button = document.getElementById('themeBtn')
  const meta = document.getElementById('metaTheme')
  initTheme()

  function sync() {
    const dark = currentTheme() === 'dark'
    if (button) {
      button.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式')
      button.title = dark ? '切换浅色模式' : '切换深色模式'
    }
    if (meta) meta.content = dark ? '#17140f' : '#f4ede0'
  }

  if (button) button.addEventListener('click', () => {
    toggleTheme()
    sync()
  })
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  media.addEventListener?.('change', () => {
    const hasCookie = document.cookie.split(';').some(item => item.trim().startsWith('dc-theme='))
    if (!hasCookie) {
      initTheme()
      sync()
    }
  })
  sync()
  return { root }
}

export function mountMenu() {
  const button = document.getElementById('menuBtn')
  const menu = document.getElementById('dcMenu')
  if (!button || !menu) return () => {}
  const close = () => {
    menu.hidden = true
    button.setAttribute('aria-expanded', 'false')
  }
  const onButton = event => {
    event.stopPropagation()
    menu.hidden = !menu.hidden
    button.setAttribute('aria-expanded', String(!menu.hidden))
  }
  const onDocument = event => {
    if (!menu.contains(event.target) && !button.contains(event.target)) close()
  }
  const onKey = event => {
    if (event.key === 'Escape') close()
  }
  button.addEventListener('click', onButton)
  document.addEventListener('click', onDocument)
  document.addEventListener('keydown', onKey)
  return () => {
    button.removeEventListener('click', onButton)
    document.removeEventListener('click', onDocument)
    document.removeEventListener('keydown', onKey)
  }
}

// 桌面顶栏四支柱下拉：点按钮开合；点外 / Escape / 焦点离开时收起。
// 面板初始带 hidden 属性，禁用 JS 时不会挡住页面；键盘 Tab 可进入面板里的站点链接。
export function mountNavGroups() {
  const groups = [...document.querySelectorAll('.dc-nav-group')]
  if (!groups.length) return () => {}
  const close = group => {
    group.querySelector('.dc-nav-panel')?.setAttribute('hidden', '')
    group.querySelector('.dc-nav-gbtn')?.setAttribute('aria-expanded', 'false')
  }
  const closeAll = except => {
    for (const group of groups) if (group !== except) close(group)
  }
  const open = group => {
    closeAll(group)
    group.querySelector('.dc-nav-panel')?.removeAttribute('hidden')
    group.querySelector('.dc-nav-gbtn')?.setAttribute('aria-expanded', 'true')
  }
  const cleanups = []
  for (const group of groups) {
    const button = group.querySelector('.dc-nav-gbtn')
    if (!button) continue
    const onButton = event => {
      event.stopPropagation()
      if (button.getAttribute('aria-expanded') === 'true') close(group)
      else open(group)
    }
    const onFocusOut = event => {
      if (!group.contains(event.relatedTarget)) close(group)
    }
    button.addEventListener('click', onButton)
    group.addEventListener('focusout', onFocusOut)
    cleanups.push(() => {
      button.removeEventListener('click', onButton)
      group.removeEventListener('focusout', onFocusOut)
    })
  }
  const onDocument = event => {
    if (!event.target.closest?.('.dc-nav-group')) closeAll(null)
  }
  const onKey = event => {
    if (event.key !== 'Escape') return
    const opened = groups.find(group => group.querySelector('.dc-nav-gbtn')?.getAttribute('aria-expanded') === 'true')
    if (opened) {
      close(opened)
      opened.querySelector('.dc-nav-gbtn')?.focus()
    } else {
      closeAll(null)
    }
  }
  document.addEventListener('click', onDocument)
  document.addEventListener('keydown', onKey)
  cleanups.push(() => {
    document.removeEventListener('click', onDocument)
    document.removeEventListener('keydown', onKey)
  })
  return () => cleanups.forEach(fn => fn())
}

export function mountChrome() {
  mountTheme()
  const offMenu = mountMenu()
  const offGroups = mountNavGroups()
  return () => {
    offMenu()
    offGroups()
  }
}