// Runs on every deploy (netlify.toml: "node build.js").
// 1) reads the stories saved by the admin panel in content/news
// 2) writes news.json (the home page list, newest first)
// 3) writes ads.json (the sticky bottom ads), feed.xml (RSS) for auto-posting to Facebook
// 4) writes one page per story at n/<id>.html, with the title and picture Facebook shows in link previews
const fs = require('fs');
const path = require('path');

const root = __dirname;
const dir = path.join(root, 'content', 'news');
const site = (process.env.URL || '').replace(/\/$/, ''); // Netlify sets URL to the live address

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const abs = p => (/^https?:\/\//.test(p) ? p : site + (p.startsWith('/') ? p : '/' + p));
const fmt = d => {
  const t = new Date(d);
  return isNaN(t) ? '' : t.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' });
};

const items = [];
if (fs.existsSync(dir)) {
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    try {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      data.id = file.replace(/\.json$/, '');
      items.push(data);
    } catch (e) {
      console.warn('Skipped ' + file + ': ' + e.message);
    }
  }
}
items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
fs.writeFileSync(path.join(root, 'news.json'), JSON.stringify(items));

// Ads for the sticky bottom bar: every file in content/ads that is switched on and has a picture
const adsDir = path.join(root, 'content', 'ads');
const ads = [];
if (fs.existsSync(adsDir)) {
  for (const file of fs.readdirSync(adsDir).sort()) {
    if (!file.endsWith('.json')) continue;
    try {
      const a = JSON.parse(fs.readFileSync(path.join(adsDir, file), 'utf8'));
      if (a.active !== false && a.image) ads.push({ title: a.title || '', image: a.image, link: a.link || '' });
    } catch (e) {
      console.warn('Skipped ad ' + file + ': ' + e.message);
    }
  }
}
fs.writeFileSync(path.join(root, 'ads.json'), JSON.stringify(ads));

const page = (n, related) => {
  const url = abs('/n/' + n.id + '.html');
  const img = abs(n.image || '/bg.webp');
  const desc = n.summary || String(n.body || '').slice(0, 160);
  const paras = String(n.body || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
    .map(p => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('\n');
  const more = related.map(r => '<li><a href="/n/' + esc(r.id) + '.html">' + esc(r.title) + '</a></li>').join('\n');
  return `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(n.title)} | TM News</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="TM News">
<meta property="og:title" content="${esc(n.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/logo-round.webp">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600&family=Noto+Serif+Bengali:wght@500;700;800&display=swap" rel="stylesheet">
<style>
:root{--paper:#f3f5fa;--card:#fff;--ink:#101828;--muted:#566074;--rule:#d8dde8;--blue:#0b3fb0;--navy:#06165f;--red:#e3171e;--link:#0b3fb0;
--display:'Noto Serif Bengali','Kalpurush',serif;--body:'Hind Siliguri','Noto Sans Bengali',system-ui,sans-serif}
@media (prefers-color-scheme:dark){:root{--paper:#0a0f1f;--card:#131a30;--ink:#eaeefb;--muted:#9aa6c4;--rule:#26304d;--link:#7ea6ff;--red:#ff5a5f;color-scheme:dark}}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.7 var(--body)}
a{color:var(--link)}
.top{background:linear-gradient(180deg,rgba(4,14,70,.6),rgba(4,14,70,.85)),url(/bg.webp) center 62%/cover;border-bottom:3px solid var(--red)}
.top .in{max-width:1180px;margin:0 auto;padding:10px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.top img{height:54px;width:auto;display:block}
.top a.back{color:#fff;font-weight:600;text-decoration:none;background:var(--red);padding:5px 14px;border-radius:4px;font-size:15px}
article{max-width:720px;margin:24px auto;background:var(--card);border:1px solid var(--rule);border-radius:6px;padding:24px clamp(16px,4vw,40px) 32px}
.tag{font-size:14px;font-weight:600;color:var(--red)}
h1{font-family:var(--display);font-size:clamp(26px,5vw,38px);line-height:1.35;margin:6px 0 8px;text-wrap:balance}
.meta{font-size:14px;color:var(--muted);margin-bottom:16px}
.wm{position:relative;margin:0 0 18px}
.wm::after{content:"";position:absolute;top:8px;right:8px;width:clamp(34px,13%,64px);aspect-ratio:1;background:url(/logo-round.webp) center/contain no-repeat;filter:drop-shadow(0 1px 3px rgba(0,0,0,.5))}
article img.main{display:block;width:100%;max-width:100%;height:auto;border-radius:4px}
.body p{margin:0 0 1.1em;font-size:18px;line-height:1.85}
.share{display:flex;gap:10px;flex-wrap:wrap;margin-top:22px;padding-top:16px;border-top:1px solid var(--rule)}
.share a{background:var(--blue);color:#fff;text-decoration:none;font-weight:600;padding:8px 16px;border-radius:4px;font-size:15px}
.more{max-width:720px;margin:0 auto 24px;padding:0 16px}
.more h2{font-family:var(--display);font-size:20px;border-bottom:3px solid var(--blue);padding-bottom:6px}
.more ul{list-style:none;margin:0;padding:0}
.more li{padding:9px 0;border-bottom:1px solid var(--rule)}
.more a{color:var(--ink);text-decoration:none}
.more a:hover{color:var(--link);text-decoration:underline}
footer{background:var(--navy);color:#dfe7ff;border-top:3px solid var(--red);padding:20px 16px;font-size:14px;text-align:center}
.adbar{position:fixed;left:0;right:0;bottom:0;z-index:30;display:none;background:var(--card);border-top:2px solid var(--red);box-shadow:0 -2px 10px rgba(0,0,0,.18)}
.adbar.on{display:block}
.adbar a,.adbar .ad{position:relative;display:flex;align-items:center;justify-content:center;height:var(--adh);text-decoration:none}
.adbar img{max-width:100%;max-height:100%;object-fit:contain;display:block}
.adbar small{position:absolute;top:0;left:0;font-size:10px;line-height:16px;padding:0 6px;background:rgba(0,0,0,.55);color:#fff}
:root{--adh:60px}
@media (min-width:720px){:root{--adh:90px}}
body.has-ad{padding-bottom:calc(var(--adh) + 6px)}
</style>
</head>
<body>
<header class="top"><div class="in">
  <a href="/"><img src="/logo-wide.webp" alt="TM News" width="162" height="54"></a>
  <a class="back" href="/">সব খবর</a>
</div></header>
<article>
  <div class="tag">${esc(n.category || '')}</div>
  <h1>${esc(n.title)}</h1>
  <div class="meta">${esc(n.author || 'TM News')} · ${esc(fmt(n.date))}</div>
  ${n.image ? '<div class="wm"><img class="main" src="' + esc(encodeURI(n.image)) + '" alt="' + esc(n.title) + '"></div>' : ''}
  <div class="body">
${paras}
  </div>
  <div class="share"><a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" rel="noopener">ফেসবুকে শেয়ার করুন</a></div>
</article>
${related.length ? '<section class="more"><h2>আরও খবর</h2><ul>\n' + more + '\n</ul></section>' : ''}
<footer>© TM News · সত্যের পথে, সবার সাথে · নাগেশ্বরী, কুড়িগ্রাম</footer>
<div class="adbar" id="adbar" aria-label="বিজ্ঞাপন"></div>
<script>
(function(){
  var bar=document.getElementById('adbar');
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  fetch('/ads.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():[]}).then(function(ads){
    ads=ads.filter(function(a){return a.image});
    if(!ads.length)return;
    var i=0;
    function show(){
      var a=ads[i%ads.length];i++;
      var img='<img src="'+esc(encodeURI(a.image))+'" alt="'+esc(a.title||'বিজ্ঞাপন')+'"><small>বিজ্ঞাপন</small>';
      var ok=/^https?:\/\//.test(a.link||'');
      bar.innerHTML=ok?'<a href="'+esc(a.link)+'" target="_blank" rel="noopener sponsored">'+img+'</a>':'<div class="ad">'+img+'</div>';
    }
    show();bar.classList.add('on');document.body.classList.add('has-ad');
    if(ads.length>1)setInterval(show,6000);
  }).catch(function(){});
})();
</script>
</body>
</html>
`;
};

const outDir = path.join(root, 'n');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
for (const n of items) {
  const related = items.filter(x => x.id !== n.id).slice(0, 5);
  fs.writeFileSync(path.join(outDir, n.id + '.html'), page(n, related));
}
// RSS feed: lets a free automation service (for example IFTTT) post each new story to the Facebook page
const rssItems = items.slice(0, 20).map(n => `  <item>
    <title>${esc(n.title)}</title>
    <link>${esc(abs('/n/' + n.id + '.html'))}</link>
    <guid isPermaLink="true">${esc(abs('/n/' + n.id + '.html'))}</guid>
    <pubDate>${new Date(n.date || 0).toUTCString()}</pubDate>
    <category>${esc(n.category || '')}</category>
    <description>${esc(n.summary || String(n.body || '').slice(0, 160))}</description>
  </item>`).join('\n');
fs.writeFileSync(path.join(root, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>TM News</title>
  <link>${esc(site || '/')}</link>
  <description>সত্যের পথে, সবার সাথে। নাগেশ্বরী, কুড়িগ্রাম থেকে সর্বশেষ সংবাদ।</description>
  <language>bn</language>
${rssItems}
</channel>
</rss>
`);

console.log('Built ' + items.length + ' stories (site URL: ' + (site || 'not set') + ')');
