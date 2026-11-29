import { createSSRApp } from 'vue'
import App from './App.vue'

const pathname = location.pathname.replace(/\/+$/, '')
const legal = pathname === '/legal'
const search = pathname === '/search'

createSSRApp(App, { legal, search }).mount('#app')
