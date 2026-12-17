import { createSSRApp } from 'vue'
import { renderToString } from '@vue/server-renderer'
import App from './App.vue'

export async function render(legal = false, search = false, pillar = '', me = false, topics = false, topic = '') {
  return renderToString(createSSRApp(App, { legal, search, pillar, me, topics, topic }))
}