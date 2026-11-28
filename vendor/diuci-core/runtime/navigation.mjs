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

export function mountChrome() {
  mountTheme()
  return mountMenu()
}
