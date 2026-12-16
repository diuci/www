import { createSSRApp } from 'vue'
import { renderToString } from '@vue/server-renderer'
import App from './App.vue'

export async function render(legal = false, search = false, pillar = '') {
  return renderToString(createSSRApp(App, { legal, search, pillar }))
}