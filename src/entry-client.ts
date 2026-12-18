import { createSSRApp } from 'vue'
import App from './App.vue'

const pathname = location.pathname.replace(/\/+$/, '')
const legal = pathname === '/legal'
const search = pathname === '/search'
const me = pathname === '/me'
const topics = pathname === '/topics'
const topic = pathname.startsWith('/topics/') ? pathname.slice('/topics/'.length) : ''
const pillar = ['/xue', '/zan', '/dong', '/wan'].includes(pathname) ? pathname.slice(1) : ''
const explore = pathname === '/explore'

createSSRApp(App, { legal, search, pillar, me, topics, topic, explore }).mount('#app')