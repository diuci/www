<script setup lang="ts">
import sites from '../vendor/diuci-core/config/sites.json'
</script>

<template>
  <main class="global-search-page dc-container">
    <header class="search-hero">
      <span class="search-kicker">主站 · 全站统一入口</span>
      <h1>全站搜一搜</h1>
      <p>古诗文、好词好句、字谜、课文、甲骨字形和游戏，一次搜完。</p>
    </header>

    <form id="global-search-form" class="search-box" action="/search/" method="get" role="search">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 21l-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0" /></svg>
      <input id="global-q" type="search" name="q" aria-label="全站搜索" placeholder="比如：明月、想家、甲骨、一江春水" autocomplete="off" enterkeyhint="search">
      <button type="submit">搜索</button>
    </form>

    <div class="search-quick" aria-label="推荐搜索">
      <span>试试</span>
      <button type="button" data-query="明月">明月</button>
      <button type="button" data-query="想家">想家</button>
      <button type="button" data-query="甲骨">甲骨</button>
      <button type="button" data-query="苏轼">苏轼</button>
      <button type="button" data-query="字谜">字谜</button>
    </div>

    <nav class="search-filters" aria-label="按站点筛选">
      <button type="button" class="on" data-site="all">全部</button>
      <button v-for="site in sites.sites" :key="site.id" type="button" :data-site="site.id">{{ site.label }}</button>
    </nav>

    <p id="search-status" class="search-status" role="status" aria-live="polite">输入关键词开始搜索。</p>
    <div id="search-results" class="search-results"></div>
    <div id="search-empty" class="search-empty" hidden>
      <h2>这回没搜到</h2>
      <p>换个短一点的关键词，或者点上面的站点筛选再找找。</p>
    </div>
    <noscript><p class="search-empty">全站搜索需要 JavaScript。也可以从顶部导航进入各分站浏览。</p></noscript>
  </main>
</template>

<style scoped>
.global-search-page{max-width:960px;padding-block:36px 56px}
.search-hero{text-align:center;margin-bottom:24px}
.search-kicker{display:inline-block;color:var(--cinnabar);font-family:var(--round);font-size:14px;letter-spacing:.1em;margin-bottom:10px}
.search-hero h1{margin:0 0 10px}
.search-hero p{color:var(--ink-soft);max-width:60ch;margin:0 auto}
.search-box{display:flex;align-items:center;gap:10px;max-width:760px;margin:0 auto;padding:8px 8px 8px 18px;border:2px solid var(--line);border-radius:999px;background:var(--surface-hi);box-shadow:var(--shadow)}
.search-box:focus-within{border-color:var(--cinnabar)}
.search-box svg{width:22px;height:22px;flex:0 0 22px;fill:none;stroke:var(--cinnabar);stroke-width:1.8;stroke-linecap:round}
.search-box input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font-family:var(--round);font-size:18px}
.search-box input::placeholder{color:var(--ink-faint)}
.search-box button{min-height:44px;padding:8px 24px;border:0;border-radius:999px;background:var(--cinnabar);color:var(--on-accent);font-family:var(--round);font-size:16px;cursor:pointer}
.search-quick{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:8px;margin:14px auto 22px;color:var(--ink-faint);font-size:14px}
.search-quick button{min-height:36px;padding:5px 13px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink-soft);font-family:var(--round);cursor:pointer}
.search-quick button:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.search-filters{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:4px 0 14px}
.search-filters::-webkit-scrollbar{display:none}
.search-filters button{flex:none;min-height:40px;padding:7px 15px;border:1px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink-soft);font-family:var(--round);cursor:pointer}
.search-filters button.on{background:var(--cinnabar);border-color:var(--cinnabar);color:var(--on-accent)}
.search-status{color:var(--ink-faint);font-size:14px;margin:8px 0 14px}
.search-results{display:grid;gap:10px}
.search-result{display:block;padding:18px 20px;border:1px solid var(--line);border-radius:16px;background:var(--surface-hi);color:var(--ink);text-decoration:none;transition:border-color .18s,transform .18s}
.search-result:hover{border-color:var(--cinnabar);transform:translateY(-2px)}
.result-top{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.result-site{display:inline-flex;align-items:center;min-height:26px;padding:3px 9px;border-radius:999px;background:var(--wash-1);color:var(--cinnabar);font-family:var(--round);font-size:12px}
.result-lookup{display:inline-flex;align-items:center;min-height:26px;padding:3px 9px;border:1px solid var(--line);border-radius:999px;color:var(--ink-soft);font-family:var(--round);font-size:12px}
.result-title{font-family:var(--round);font-size:19px;line-height:1.45}
.result-desc{color:var(--ink-soft);font-size:15px;line-height:1.75;margin-top:6px}
.search-empty{text-align:center;padding:36px 20px;border:1px dashed var(--line);border-radius:16px;background:var(--surface)}
.search-empty h2{font-family:var(--round)}
.search-empty p{color:var(--ink-soft)}
@media(max-width:640px){
  .global-search-page{padding-top:22px}
  .search-box{padding-left:14px}
  .search-box input{font-size:16px}
  .search-box button{padding-inline:18px}
  .search-result{padding:15px 16px}
}
</style>
