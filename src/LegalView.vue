<script setup lang="ts">
import todayData from './today.json'
const S: any = (todayData as any).stats || {}
const fmtN = (n: any) => Number(n || 0).toLocaleString('en-US')
const sourceLinks = [
  { name: '古诗文内容仓 PROVENANCE', href: 'https://github.com/diuci/chinese-language-k12/blob/main/PROVENANCE.md' },
  { name: '字谜内容仓 PROVENANCE', href: 'https://github.com/diuci/chinese-character-riddle/blob/main/PROVENANCE.md' },
  { name: '甲骨内容仓 PROVENANCE', href: 'https://github.com/diuci/chinese-oracle-bone-script/blob/main/PROVENANCE.md' },
  { name: '词典与转换表许可核验登记', href: 'https://github.com/diuci/chinese-language-k12/blob/main/docs/dictionary-license-review.md' },
  { name: '好词好句版权判级报告', href: 'https://github.com/diuci/chinese-language-k12/blob/main/docs/ciju-rights.md' },
  { name: '汉兜上游 NOTICE', href: 'https://github.com/diuci/handle/blob/main/NOTICE' }
]
</script>

<template>
  <main class="legal-page dc-container" id="main-content" tabindex="-1">
    <header class="legal-hero">
      <span class="legal-kicker">全站统一说明</span>
      <h1>版权、来源与免责</h1>
      <p>这里集中说明丢词夺理 · 中文游乐园各站点的内容来源、许可边界、数据使用和纠错方式。各站的版权、来源、隐私与免责说明以本页为准。</p>
      <p class="legal-updated">最后更新：2026 年 12 月 31 日</p>
    </header>

    <nav class="legal-index" aria-label="法律中心目录">
      <a href="#about">站点性质</a>
      <a href="#rights">内容与代码许可</a>
      <a href="#sources">来源台账</a>
      <a href="#accuracy">准确性与使用边界</a>
      <a href="#privacy">隐私与本地数据</a>
      <a href="#parents">家长与老师</a>
      <a href="#contact">纠错与侵权通知</a>
    </nav>

    <section id="about" class="legal-section">
      <h2>1. 站点性质</h2>
      <p>丢词夺理（diuci.com）是陪小朋友和青少年玩中文的站点集合，包含主站、学语文、积累馆、画甲骨、连词成句、猜字谜、汉兜、游戏乐园，以及独立游戏站遗失月冕和知识擂台。</p>
      <p>本站不是出版社、教材编写组、学校或教育机构，与人民教育出版社及任何第三方同名产品无关联。课文册次、课标篇目等标记只用于说明学习阶段，不代表官方推荐、授权或认证。</p>
    </section>

    <section id="rights" class="legal-section">
      <h2>2. 内容与代码许可</h2>
      <div class="legal-table-wrap">
        <table>
          <thead><tr><th>范围</th><th>权利状态</th><th>使用说明</th></tr></thead>
          <tbody>
            <tr><td>古诗文、课文与古典字谜原文</td><td>按作者卒年、年代上限和逐篇证据判断公有领域</td><td>可自由使用；转载时仍建议标明出处</td></tr>
            <tr><td>本站原创注释、译文、赏析、拆联、字源解说与选篇编排</td><td>CC BY 4.0</td><td>复制、改编、商用须署名</td></tr>
            <tr><td>积累馆（好词好句 / 歇后语 / 成语典故 / 名言警句 / 对联）</td><td>好词好句公开 {{ fmtN(S.ciju) }} 条全部为 verified_public（{{ fmtN(S.cijuVerified) }} 条古典公版 + {{ S.cijuNewQuotes }} 条公版诗文新编摘句，均摘自仓内公版古诗文），其余 {{ fmtN(S.cijuOffArchive) }} 条下架留档不上站；歇后语为民间口传整理；成语典故、名言、对联原文公版，自撰内容 CC BY 4.0</td><td>按条标注来源与许可；好词好句不展示未核验条目；权利人可联系处理</td></tr>
            <tr><td>甲骨卜辞与甲骨字形数据</td><td>卜辞原文按公有领域处理；字形示意图与自撰释义为 CC BY 4.0；256 字原拓片来自 KLOBIP/OBIMD（CC BY 4.0），4 字参考图来自 Wikimedia Commons（公版 / CC0），1 字无原图、仅笔画渲染</td><td>第三方拓片与图像逐字标注来源，不使用网站默认许可覆盖</td></tr>
            <tr><td>主站、统一核心及大部分站点代码</td><td>MIT</td><td>保留各仓版权与许可声明</td></tr>
            <tr><td>字谜呈现层代码</td><td>CC BY 4.0</td><td>以 zimi-site 仓库 LICENSE 为准</td></tr>
            <tr><td>汉兜上游代码与成语等第三方数据</td><td>代码 MIT / Unicode License；繁简表为 MIT（tongwen-dict）；成语词形与读音上游权利未核验，已降级为无释义词形/读音并列入替换池</td><td>保留上游版权、数据来源和许可文件；不展示释义</td></tr>
            <tr><td>遗失月冕</td><td>项目原创代码、程序化像素画面与 WebAudio 实时合成音效/配乐；甲骨字形数据来自内容仓</td><td>不加载外部音频或图片文件；甲骨字形按内容仓台账标注来源与许可</td></tr>
            <tr><td>知识擂台（{{ fmtN(S.quiz) }} 道题）</td><td>题目依据故事馆公版史料与本站自撰解析编写，代码 MIT</td><td>逐题标注原故事入口；单机运行，成绩仅保存在本机，不联网上传</td></tr>
            <tr><td>主题配图与故事馆配图（30 张）</td><td>克利夫兰艺术博物馆 Open Access（CC0）</td><td>逐张记录作者、馆藏号、原始页面与许可，见图片与授权台账</td></tr>
          </tbody>
        </table>
      </div>
      <p class="legal-note">建议署名：「来源：丢词夺理 diuci.com / 对应内容仓」。公有领域的是原文，不等于本站原创注释、译文、赏析和编排也进入公有领域。</p>
    </section>

    <section id="sources" class="legal-section">
      <h2>3. 来源台账</h2>
      <p>内容可以追溯，但不把“搜到过”当成“已核验”。诗文用字以公开教材信息交叉比对，商业站点只比对异文，不复制其注释、译文或赏析。</p>
      <ul class="legal-links">
        <li v-for="item in sourceLinks" :key="item.href"><a :href="item.href" target="_blank" rel="noopener">{{ item.name }}</a></li>
      </ul>
      <p>主要第三方来源包括 chinese-poetry、Unicode Unihan、汉兜上游、chinese-xinhua 成语资料、KLOBIP/OBIMD 与 Wikimedia Commons 甲骨拓片/参考图、克利夫兰艺术博物馆 Open Access 图片（CC0），以及各内容仓台账中逐条列明的来源。教材与课标文件只用于篇目、册次和考试范围等事实性整理，不复制教材正文以外的受保护编排。逐条来源、作者、许可与判定依据以各内容仓 PROVENANCE、图片与授权台账和逐篇标注为准。</p>
    </section>

    <section id="accuracy" class="legal-section">
      <h2>4. 准确性与使用边界</h2>
      <p>本站按“现状（AS IS）”提供，不担保用字、读音、作者归属、译文、赏析、背诵范围或游戏判定完全没有错误。各地教材可能存在异文，课标与教材也会修订。</p>
      <p>本站不构成教学建议、考试建议或法律意见。备考请以教材、老师和学校要求为准；转载、出版、商用或二次改编前，请自行核验权利状态并遵守相应许可。</p>
    </section>

    <section id="privacy" class="legal-section">
      <h2>5. 隐私与本地数据</h2>
      <ul>
        <li>不提供账号注册，不收集姓名、手机号、邮箱、学校等个人信息，也不收集儿童个人信息。</li>
        <li>主题偏好通过 <code>dc-theme</code> Cookie 在 .diuci.com 子域间同步；收藏计数与最近浏览条目的标题、链接、时间通过 <code>dc-learn</code> Cookie 在子域间同步，用于显示“上次学到哪”。</li>
        <li>学习进度、收藏、复习队列、游戏记录、设置和搜索历史保存在浏览器 localStorage；积累馆好词好句的检索数据缓存在 IndexedDB。</li>
        <li>遗失月冕与知识擂台均为单机游戏：最高分、答题记录、每日完成状态和设置只保存在当前设备的浏览器里，不联网上传；清除站点数据即可重置。</li>
        <li>故事馆阅读进度、首页今日打卡、主题打卡、阅读设置（字号、行距、读法筛选）都只保存在当前设备的浏览器里，不上传、不需要登录；换设备不会同步。</li>
        <li>如使用“导出码 / 导入码”迁移本机学习记录，内容仅在你主动复制、粘贴或保存时流转，本站服务器不接收、不保存。</li>
        <li>积累馆的 Service Worker 只缓存页面外壳、运行资源、访问过的页面，以及你主动点“离线保存本路线”后存入本机的故事路线离线包；均保存在本机，不用作访问追踪，可在浏览器的站点数据中清理。</li>
        <li>“按你所在的地方找”只在你主动点击并授权后读取位置，距离计算在当前浏览器本地完成，不上传坐标。</li>
        <li>本站不加载第三方统计、广告或追踪脚本，也不把上述本地数据上传到本站服务器或出售。</li>
      </ul>
    </section>

    <section id="parents" class="legal-section">
      <h2>6. 家长与老师说明</h2>
      <ul>
        <li>本站面向儿童与青少年中文学习，但不提供社交、评论、上传、聊天或账号系统，孩子无需填写任何个人资料即可阅读和练习。</li>
        <li>所有学习记录只存在当前设备；家长可在浏览器站点数据中清除，或在“我的”页面按需清理本机记录。</li>
        <li>故事馆按“低年级亲子共读 / 中高年级自主阅读”标注读法建议；故事区分史书、神话传说与寓言小说，不把传说当史实。</li>
        <li>内容以公版原文与本站自撰导读、问答为主，配图选用可商用 CC0 馆藏图片并逐张登记台账；发现不当内容可通过下方邮箱反馈。</li>
      </ul>
    </section>

    <section id="contact" class="legal-section">
      <h2>7. 纠错与侵权通知</h2>
      <p>发现内容错误、出处疑点或权利问题，请发送邮件至 <a href="mailto:hi@diuci.com">hi@diuci.com</a>，或到对应内容仓提交 Issue。</p>
      <p>请写明具体站点、页面或篇目、你认为正确的内容、依据，以及你希望如何处理。核实后会更正、下架、补充授权或保留处理记录。</p>
      <p class="legal-note">本页是站点版权与使用说明，不构成法律文件或法律意见。</p>
    </section>
  </main>
</template>

<style scoped>
.legal-page{padding-block:32px 48px;max-width:960px}
.legal-hero{padding:28px;border:1px solid var(--line);border-radius:var(--dc-card-radius);background:var(--card-grad);box-shadow:var(--shadow)}
.legal-kicker{display:inline-block;color:var(--cinnabar);font-family:var(--round);font-size:14px;letter-spacing:.12em;margin-bottom:10px}
.legal-hero h1{margin:0 0 12px}
.legal-hero p{color:var(--ink-soft);max-width:70ch}
.legal-updated{font-size:var(--dc-fs-small);color:var(--ink-faint);margin-top:12px}
.legal-index{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0}
.legal-index a{display:inline-flex;align-items:center;min-height:var(--dc-control-h);padding:8px 14px;border:1px solid var(--line);border-radius:var(--dc-control-radius);background:var(--surface-hi);color:var(--ink-soft);text-decoration:none}
.legal-index a:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.legal-section{scroll-margin-top:80px;padding:26px 0;border-bottom:1px dashed var(--line)}
.legal-section:last-child{border-bottom:0}
.legal-section h2{margin-bottom:14px}
.legal-section p,.legal-section li{color:var(--ink-soft)}
.legal-section ul{padding-left:22px}
.legal-section li+li{margin-top:8px}
.legal-section a{color:var(--cinnabar)}
.legal-section code{font-family:ui-monospace,Consolas,monospace;background:var(--tag-bg);padding:2px 6px;border-radius:6px}
.legal-table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:var(--radius-sm);margin:16px 0}
.legal-table-wrap table{width:100%;min-width:680px;border-collapse:collapse;background:var(--surface-hi)}
.legal-table-wrap th,.legal-table-wrap td{padding:13px 14px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
.legal-table-wrap th{font-family:var(--round);font-weight:400;color:var(--ink);background:var(--surface-3)}
.legal-table-wrap tr:last-child td{border-bottom:0}
.legal-note{padding:14px 16px;border-left:3px solid var(--gold);background:var(--wash-1);border-radius:0 var(--radius) var(--radius) 0}
.legal-links{display:grid;gap:8px}
@media(max-width:640px){
  .legal-page{padding-top:16px}
  .legal-hero{padding:20px}
  .legal-index{gap:6px}
  .legal-index a{padding:7px 11px}
}
</style>
