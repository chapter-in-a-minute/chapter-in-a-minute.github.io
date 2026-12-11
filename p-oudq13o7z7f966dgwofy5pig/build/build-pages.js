/* يبني صفحات «افهم النفسية» من data/content.json — من غير أي تغيير في النص */
const fs=require('fs'), path=require('path');
const ROOT=path.join(__dirname,'..');
const C=JSON.parse(fs.readFileSync(path.join(ROOT,'data','content.json'),'utf8'));
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const attr=esc;

const ICONS={
  book:'<path d="M4.5 5.5A2 2 0 0 1 6.5 3.5h5v17h-5a2 2 0 0 1-2-2v-13Z"/><path d="M19.5 5.5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 0 2-2v-13Z"/>',
  brain:'<path d="M12 6.6a3 3 0 0 0-5.8-.9A3 3 0 0 0 4 8.7a3 3 0 0 0 .8 4.7A3 3 0 0 0 8 18a3 3 0 0 0 4-2.8V6.6Z"/><path d="M12 6.6a3 3 0 0 1 5.8-.9A3 3 0 0 1 20 8.7a3 3 0 0 1-.8 4.7A3 3 0 0 1 16 18a3 3 0 0 1-4-2.8V6.6Z"/>',
  person:'<path d="M12 12.2a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z"/><path d="M5 20c0-3.4 3.1-6.2 7-6.2s7 2.8 7 6.2"/>',
  mask:'<path d="M4 6.2c3-1.4 5-1.4 8 0 3-1.4 5-1.4 8 0v4.9c0 4.4-3.6 8-8 8s-8-3.6-8-8V6.2Z"/><path d="M9 11.4h.01M15 11.4h.01"/>',
  heart:'<path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9Z"/>',
  chat:'<path d="M4 6h16v10H9.5L4 20V6Z"/><path d="M8 11h8"/>',
  child:'<path d="M12 10.4a2.9 2.9 0 1 0 0-5.8 2.9 2.9 0 0 0 0 5.8Z"/><path d="M7 20v-2.6a5 5 0 0 1 10 0V20"/>',
  pill:'<path d="M10 20 20 10a4 4 0 0 0-5.7-5.7L4.3 14.3A4 4 0 0 0 10 20Z"/><path d="M8 16 16 8"/>',
  cross:'<path d="M12 3.5v17M7 8.5h10"/>',
  shield:'<path d="M12 3.2 19 6v6.2c0 4-3 7-7 8.8-4-1.8-7-4.8-7-8.8V6l7-2.8Z"/><path d="M9 12l2 2 4-4"/>',
  patterns:'<path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M3.5 19.5c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2"/><path d="M16 5.4a3 3 0 0 1 0 5.2"/><path d="M17.4 14.6c2 .6 3.4 2.4 3.4 4.9"/>'
};
const svg=(name,cls)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'+(cls?' class="'+cls+'"':'')+'>'+(ICONS[name]||ICONS.book)+'</svg>';
const arrowL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const arrowR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

const SPLASH=[
 ['430','932','3','1290x2796'],['393','852','3','1179x2556'],['428','926','3','1284x2778'],['414','896','3','1242x2688'],
 ['390','844','3','1170x2532'],['375','812','3','1125x2436'],['414','896','2','828x1792'],['375','667','2','750x1334'],
 ['768','1024','2','1536x2048'],['834','1194','2','1668x2388'],['1024','1366','2','2048x2732'],['820','1180','2','1640x2360'],
 ['810','1080','2','1620x2160'],['744','1133','2','1488x2266']
].map(s=>`<link rel="apple-touch-startup-image" media="(device-width: ${s[0]}px) and (device-height: ${s[1]}px) and (-webkit-device-pixel-ratio: ${s[2]})" href="/p-oudq13o7z7f966dgwofy5pig/splash/${s[3]}.png">`).join('\n');

const BUILD='psy-20261211-1830';
const CSP="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob: data:; connect-src 'self' blob: data:; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'";

const TOOLS=`<div class="tools" role="group" aria-label="أدوات القراءة">
  <button class="pillbtn" type="button" data-act="zout" aria-label="تصغير الخط">أ−</button>
  <button class="pillbtn pct" type="button" data-act="pct" aria-label="إرجاع حجم الخط إلى ١٠٠٪">١٠٠٪</button>
  <button class="pillbtn" type="button" data-act="zin" aria-label="تكبير الخط">أ+</button>
  <button class="pillbtn" type="button" data-act="lhout" aria-label="تقليل تباعد الأسطر">ت−</button>
  <button class="pillbtn" type="button" data-act="lhin" aria-label="زيادة تباعد الأسطر">ت+</button>
</div>`;

function shell(o){
  return `<!doctype html>
<html lang="ar" dir="rtl" data-theme="light">
<head>
<meta charset="utf-8">${o.build?`
<meta name="app-build" content="${BUILD}">`:""}
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">
<meta name="color-scheme" content="light dark">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f5efe3">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="افهم النفسية">
${SPLASH}
<meta name="description" content="تطبيق تفاعلي يشرح علم النفس والاضطرابات النفسية والسلوك بلغة واضحة، بمصادر حديثة.">
<link rel="icon" type="image/png" sizes="32x32" href="/p-oudq13o7z7f966dgwofy5pig/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/p-oudq13o7z7f966dgwofy5pig/favicon-16.png">
<link rel="icon" type="image/png" sizes="48x48" href="/p-oudq13o7z7f966dgwofy5pig/favicon-48.png">
<link rel="manifest" href="/p-oudq13o7z7f966dgwofy5pig/manifest.webmanifest">
<link rel="apple-touch-icon" href="/p-oudq13o7z7f966dgwofy5pig/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>${esc(o.title)}</title>
<script>try{var t=localStorage.getItem("psy.theme");if(t)document.documentElement.setAttribute("data-theme",t);
var z=localStorage.getItem("psy.z"),lh=localStorage.getItem("psy.lh");
if(z)document.documentElement.style.setProperty("--z",z);if(lh)document.documentElement.style.setProperty("--lh",lh);}catch(e){}</script>
<script>/* روابط قديمة زي #/brain تروح لصفحة القسم الجديدة */(function(){var h=(location.hash||"").replace("#","");if(h.charAt(0)==="/")h=h.slice(1);if(h.charAt(h.length-1)==="/")h=h.slice(0,-1);if(!h)return;var ids={intro:1,brain:1,personality:1,psychopathy:1,disorders:"psychopathy",why:1,child:1,treatment:1,spiritual:1,skills:1};if(ids[h]!==undefined)location.replace("/p-oudq13o7z7f966dgwofy5pig/sec/"+(ids[h]===1?h:ids[h])+".html")})();</script>
<link rel="stylesheet" href="/p-oudq13o7z7f966dgwofy5pig/ui.css">
</head>
<body>
<div class="prog" aria-hidden="true"></div>
<header class="hd">
  <div class="hd-in">
    <div class="hd-top">
      <div class="side"><button class="pillbtn sq" type="button" data-act="theme" aria-pressed="false" aria-label="الوضع الداكن"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"/></svg></button></div>
      <div class="hd-t">
        <h1>${o.h1||'افهم النفسية'}</h1>
        <p><span class="sub-full">${o.sub||'علم النفس والاضطرابات والسلوك بلغة واضحة'}</span><span class="sub-short">${o.subShort||'علم النفس'}</span></p>
      </div>
      <div class="side end">${o.back ? `<a class="pillbtn bk" href="${o.back}" data-back aria-label="رجوع">${arrowR}<span>رجوع</span></a>` : ''}<a class="hd-icon" href="/p-oudq13o7z7f966dgwofy5pig/" aria-label="افهم النفسية"><img src="/p-oudq13o7z7f966dgwofy5pig/icon-192.png" alt="" width="56" height="56"></a></div>
    </div>
    ${TOOLS}
  </div>
</header>
${o.main}
<footer class="appcredit"><p>تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ربيع ويصا</span> وهدفه مساعدة الكاهن والخادم في خدمتهم</p></footer>
<button class="totop" type="button" data-act="top" aria-label="أعلى الصفحة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:22px;height:22px"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>
<script src="/p-oudq13o7z7f966dgwofy5pig/ui.js" defer></script>
<script src="/boot-guard.js" defer></script>
<script src="/update-pill.js" defer></script>
<script>/* رجوع خطوة واحدة داخل الموقع: خطوة للخلف، والصفحة الأب لو مفيش خطوة، وممنوع الخروج بره الموقع */(function(){var K='site-nav-v1',S='a.bk[href],a.tbk[href],a.bkhub[href],a[data-back][href],a.back[href],a[aria-label="رجوع"][href],a.home[aria-label="رجوع"][href],.appbar-back[href]',c=location.pathname+location.search,s=[];try{s=JSON.parse(sessionStorage.getItem(K)||'[]')||[]}catch(e){s=[]}if(s[s.length-1]!==c){if(s.length>1&&s[s.length-2]===c)s.pop();else s.push(c);try{sessionStorage.setItem(K,JSON.stringify(s.slice(-40)))}catch(e){}}var d=s.length>1;document.addEventListener('click',function(e){if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;var t=e.target&&e.target.closest?e.target.closest(S):null;if(!t)return;var h=t.getAttribute('href')||'';if(!h||h.charAt(0)==='#')return;var u;try{u=new URL(h,location.href)}catch(x){return}if(u.origin!==location.origin)return;if(u.pathname+u.search===c&&!u.hash)return;e.preventDefault();e.stopPropagation();if(d&&history.length>1){history.back();return}location.href=u.pathname+u.search+u.hash},true)})();</script>
<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/p-oudq13o7z7f966dgwofy5pig/sw.js',{updateViaCache:'none'}).then(function(r){try{r.update()}catch(e){}}).catch(function(){})})}</script>
</body>
</html>`;
}

/* ---------- node rendering ---------- */
function renderNodes(nodes,secId){
  return (nodes||[]).map(n=>renderNode(n,secId)).join('\n');
}
function renderNode(n,secId){
  if(!n) return '';
  switch(n.n){
    case 'sec': {
      const inner=(n.items||[]).map(x=>renderNode(x,secId)).join('\n');
      return `<section class="blk" id="${attr(n.id)}">
  <div class="blk-eyebrow">${esc(n.label||'')}</div>
  <h2>${esc(n.h||'')}</h2>
  <div class="prose">
${inner}
  </div>
</section>`;
    }
    case 'text': {
      let h=(n.p||[]).map(t=>`<p>${esc(t)}</p>`).join('\n');
      if(n.quote) h+=`\n<div class="quote">${esc(n.quote)}</div>`;
      if(n.callout) h+=`\n<div class="callout ${n.callout.tone==='warning'?'warning':'note'}"><strong>${esc(n.callout.title||'')}</strong><p>${esc(n.callout.body||'')}</p></div>`;
      return h;
    }
    case 'p': return `<p>${esc(n.text)}</p>`;
    case 'h3': return `<h3>${esc(n.text)}</h3>`;
    case 'cap': return `<p class="cap">${esc(n.text)}</p>`;
    case 'quote': return `<div class="quote">${esc(n.text)}</div>`;
    case 'callout': return `<div class="callout ${n.tone==='warning'?'warning':(n.tone==='note'?'note':'gold')}"><strong>${esc(n.title||'')}</strong><p>${esc(n.text||'')}</p></div>`;
    case 'facts': {
      const rows=(n.items||[]).map(it=>`<div class="fact"><span class="k">${esc(it[0])}</span><span class="v">${esc(it[1])}</span></div>`).join('\n');
      return `<div class="facts">\n${rows}\n</div>`+(n.cap?`\n<p class="cap">${esc(n.cap)}</p>`:'');
    }
    case 'rows': {
      const items=(n.items||[]).map(it=>`<li><span class="num">${esc(it.num)}</span><div><b>${esc(it.t)}</b><p>${esc(it.b)}</p></div></li>`).join('\n');
      return `<ol class="rows">\n${items}\n</ol>`+(n.cap?`\n<p class="cap">${esc(n.cap)}</p>`:'');
    }
    case 'cards': {
      const items=(n.items||[]).map(it=>`<div><b>${esc(it.t)}</b><p>${esc(it.b)}</p></div>`).join('\n');
      return `<div class="mini">\n${items}\n</div>`+(n.cap?`\n<p class="cap">${esc(n.cap)}</p>`:'');
    }
    case 'steps': {
      const items=(n.items||[]).map(t=>`<li>${esc(t)}</li>`).join('\n');
      return `<ol class="steps">\n${items}\n</ol>`+(n.cap?`\n<p class="cap">${esc(n.cap)}</p>`:'');
    }
    case 'table': {
      const head=(n.head||[]).map((h,i)=>`<th scope="col">${esc(h)}</th>`).join('');
      const rows=(n.rows||[]).map(r=>{
        const cells=r.map((c,i)=>i===0?`<th scope="row">${esc(c)}</th>`:`<td>${esc(c)}</td>`).join('');
        return `<tr>${cells}</tr>`;
      }).join('\n');
      return `<div class="tblwrap"><table>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${rows}\n</tbody>\n</table></div>`+(n.cap?`\n<p class="cap">${esc(n.cap)}</p>`:'');
    }
    case 'myths': {
      const items=(n.items||[]).map(it=>`<div class="myth" data-open="0">
  <button class="myth-btn" type="button" aria-expanded="false"><span class="q">${esc(it.claim)}</span><span class="tg">اكشف</span></button>
  <div class="myth-body" hidden-less>
    <p>${esc(it.body)}</p>
    ${it.ref?`<p class="myth-ref">المصدر: <a href="${attr(it.ref.u)}" target="_blank" rel="noopener noreferrer">${esc(it.ref.t)}</a></p>`:''}
    ${(!it.ref&&it.general)?`<p class="myth-ref">توضيح عام مبني على الإجماع السريري، دون مصدر محدد في هذا التطبيق.</p>`:''}
  </div>
</div>`).join('\n');
      return `<div class="myths">\n${items}\n</div>`;
    }
    case 'quiz': {
      const qs=(n.items||[]).map((q,i)=>`<div class="q" data-answer="${q.answer}">
  <p class="q-title">${i+1}. ${esc(q.q)}</p>
  <div class="q-opts">${q.options.map((o,j)=>`<button class="opt" type="button">${esc(o)}</button>`).join('')}</div>
  <p class="q-why" hidden>${esc(q.why)}</p>
</div>`).join('\n');
      return `<div class="quiz" data-quiz>\n${qs}\n<p class="score"></p>\n<button class="ghost" type="button">أعد الاختبار</button>\n</div>`;
    }
    case 'calc': {
      const vals=n.vals||[10,20,30,50,100,200,300,500,1000,5000,10000];
      return `<div class="wheel-wrap" data-calc data-vals='${attr(JSON.stringify(vals))}' data-rows='${attr(JSON.stringify(n.rows||[]))}'>
  <div class="wheel"><ul></ul><div class="wheel-mid" aria-hidden="true"></div></div>
  <div class="calc-out"></div>
</div>`;
    }
    case 'sources': {
      const items=(n.items||[]).map(s=>`<a href="${attr(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t)}</a>`).join('\n');
      return `<div class="sources">\n${items}\n</div>`;
    }
    default: return '';
  }
}

function firstText(nodes){
  for(const n of nodes||[]){
    if(!n) continue;
    if(n.n==='p'&&n.text) return n.text;
    if(n.n==='text'&&n.p&&n.p[0]) return n.p[0];
    if(n.n==='cap'&&n.text) return n.text;
    if(n.n==='callout'&&n.text) return n.text;
    if(n.n==='h3'&&n.text) return n.text;
    if(n.n==='facts'&&n.items&&n.items[0]) return n.items[0][1]||n.items[0][0];
    if(n.n==='rows'&&n.items&&n.items[0]) return n.items[0].t+': '+n.items[0].b;
    if(n.n==='cards'&&n.items&&n.items[0]) return n.items[0].t+': '+n.items[0].b;
    if(n.n==='steps'&&n.items&&n.items[0]) return n.items[0];
    if(n.n==='table'&&n.rows&&n.rows[0]) return n.rows[0].slice(1).join(' · ');
    if(n.n==='myths'&&n.items&&n.items[0]) return n.items[0].body;
    if(n.n==='quiz'&&n.items&&n.items[0]) return n.items[0].q;
    if(n.n==='sources'&&n.items&&n.items[0]) return n.items[0].t;
    if(n.items&&Array.isArray(n.items)){ const t=firstText(n.items.filter(x=>x&&x.n)); if(t) return t; }
  }
  return '';
}

/* ---------- home: عشرة أقسام في سطرين + قايمة عناصر القسم تحت الخانات ---------- */
const BASE='/p-oudq13o7z7f966dgwofy5pig/';
const PAT=(()=>{try{return JSON.parse(fs.readFileSync(path.join(ROOT,'patterns','anmat.json'),'utf8'))}catch(e){return {patterns:[]}}})();

/* نفس تقسيم صفحة القسم بالحرف: بارت / قسم / عقدة مفردة */
function blocksOf(s){
  return (s.nodes||[]).map(n=>n.n==='part'?{part:true,id:n.id,h:n.h}
    :n.n==='sec'?{id:n.id,label:n.label,h:n.h,nodes:n.items||[]}
    :{id:n.id,label:n.label||'',h:n.h||'',nodes:[n]});
}
const bTitle=b=>b.h||b.label||(firstText(b.nodes)||'').slice(0,40)||'موضوع';

const HOME_CARDS=[
  ...C.sections.map(s=>{
    const blocks=blocksOf(s), topics=blocks.filter(b=>!b.part);
    const items=blocks.map(b=>b.part?{part:true,h:b.h}
      :{n:topics.indexOf(b)+1,t:bTitle(b),s:(firstText(b.nodes)||'').slice(0,120),href:BASE+'sec/'+s.id+'/'+b.id+'.html'});
    const n=items.filter(x=>!x.part).length;   /* العدد من العناصر نفسها، مش من قايمة مكتوبة */
    return {
      id:s.id, href:BASE+'sec/'+s.id+'.html', icon:s.icon, title:s.title, desc:s.desc,
      count:n, topics:s.topics, unit:n>4?'مواضيع':'موضوع', items:items
    };
  }),
  {id:'patterns',href:BASE+'patterns/',icon:'patterns',title:'أنماط الشخصية',desc:'اثنا عشر نمطًا، والأمزجة الأربعة، وطرق التعامل، واختبار سريع.',count:(PAT.patterns||[]).length,topics:[],unit:'نمطًا',
   items:(PAT.patterns||[]).map(p=>({n:p.n,t:p.name,s:p.short||'',href:BASE+'patterns/#/p/'+p.id}))}
];

const cards=HOME_CARDS.map(c=>`<a class="card" href="${c.href}" data-id="${attr(c.id)}" data-inl="${attr(c.id)}" aria-expanded="false" aria-controls="inl-${attr(c.id)}" data-topics="${attr((c.topics||[]).join('|'))}" data-search-text="${attr([c.title,c.desc,(c.topics||[]).join(' ')].join(' '))}">
  <div class="card-top">
    <span class="ico">${svg(c.icon)}</span>
    <h3>${esc(c.title)}</h3>
  </div>
  <p>${esc(c.desc)}</p>
  <span class="card-hit" style="display:none"></span>
  <div class="card-foot">
    <span class="tag">${c.count} ${c.unit}</span>
    <span class="go">افتح القسم <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>
  </div>
</a>`).join('\n');

const inlBoxes=HOME_CARDS.map(c=>{
  const rows=c.items.map(it=>it.part
    ?`<div class="inl-part">${esc(it.h)}</div>`
    :`<a class="inl-row" href="${attr(it.href)}"><span class="inl-n">${it.n}</span><span class="inl-tx"><span class="inl-t">${esc(it.t)}</span>${it.s?`<span class="inl-s">${esc(it.s)}</span>`:''}</span></a>`).join('\n');
  const n=c.items.filter(x=>!x.part).length;
  return `<div class="inl" id="inl-${attr(c.id)}" data-inl-box="${attr(c.id)}" hidden>
  <div class="inl-head"><span class="inl-h">${esc(c.title)}</span><span class="inl-ct">${n} ${c.unit}</span><a class="inl-all" href="${c.href}">القسم كامل</a><button class="inl-x" type="button" aria-label="إغلاق القايمة">إغلاق ✕</button></div>
  <div class="inl-grid">
${rows}
  </div>
</div>`;
}).join('\n');

const homeScript=`<script>/* الخانة تفتح عناصرها تحت الشباتر في نفس الصفحة — والعنصر يفتح في صفحة لوحده */
(function(){
  var KEY='psy.open.v1', wrap=document.querySelector('[data-inlwrap]');
  var cards=[].slice.call(document.querySelectorAll('a.card[data-inl]'));
  if(!wrap||!cards.length) return;
  function box(id){ return document.getElementById('inl-'+id); }
  function closeAll(keep){
    cards.forEach(function(c){ if(c.getAttribute('data-inl')!==keep) c.setAttribute('aria-expanded','false'); });
    [].forEach.call(wrap.children,function(b){ if(b.getAttribute('data-inl-box')!==keep) b.hidden=true; });
  }
  function open(id){
    var b=box(id); if(!b) return null;
    closeAll(id); b.hidden=false;
    var c=document.querySelector('a.card[data-inl="'+id+'"]');
    if(c) c.setAttribute('aria-expanded','true');
    try{ sessionStorage.setItem(KEY,id); }catch(e){}
    return b;
  }
  /* الخانة اللي اتفتحت تفضل في الشاشة، والقايمة تبان تحتها */
  function reveal(card,b){
    var r=b.getBoundingClientRect(), vh=window.innerHeight||0;
    if(r.top>vh-160){
      var y=card.getBoundingClientRect().top+(window.scrollY||window.pageYOffset||0)-12;
      window.scrollTo({top:y<0?0:y,behavior:'smooth'});
    }
  }
  function close(){
    closeAll(null);
    try{ sessionStorage.removeItem(KEY); sessionStorage.removeItem(KEY+'.y'); }catch(e){}
  }
  /* فتح خانة بلينك: ?open=intro */
  var qopen=''; try{ qopen=new URLSearchParams(location.search).get('open')||''; }catch(e){}
  var start=qopen||null;
  if(!start){ try{ start=sessionStorage.getItem(KEY); }catch(e){} }
  if(start&&box(start)){
    var y=0; try{ y=+(sessionStorage.getItem(KEY+'.y')||0); }catch(e){}
    open(start);
    if(y>0) requestAnimationFrame(function(){ window.scrollTo(0,y); });
  }
  document.addEventListener('click',function(e){
    var x=e.target.closest?e.target.closest('.inl-x'):null;
    if(x){ e.preventDefault(); close(); return; }
    var a=e.target.closest?e.target.closest('a.card[data-inl]'):null;
    if(!a) return;
    if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return; /* فتح في تاب جديد يفضل زي ما هو */
    e.preventDefault();
    var id=a.getAttribute('data-inl');
    if(a.getAttribute('aria-expanded')==='true'){ close(); return; }
    open(id,true);
  },true);
  /* أي عنصر: نتذكر مكان الصفحة عشان الرجوع يرجّعه لنفس الموضع */
  document.addEventListener('click',function(e){
    var r=e.target.closest?e.target.closest('.inl-row'):null;
    if(!r) return;
    try{ sessionStorage.setItem(KEY+'.y',String(Math.round(window.scrollY||window.pageYOffset||0))); }catch(e){}
  },true);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); });
  var q=document.querySelector('[data-search]');
  if(q) q.addEventListener('input',function(){ if(q.value.trim()) close(); });
})();</script>`;

const homeMain=`<main class="wide">
  <div class="searchbox">
    <label class="sr" for="q">ابحث في الأقسام والمواضيع</label>
    <input id="q" type="search" inputmode="search" autocomplete="off" placeholder="ابحث في الأقسام والمواضيع" data-search>
    <span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" style="width:20px;height:20px"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg></span>
  </div>
  <div class="sec-h"><h2>الفهرس</h2><span class="cnt">عشرة أقسام</span></div>
  <div class="grid" data-grid>
${cards}
  </div>
  <div class="inl-wrap" data-inlwrap>
${inlBoxes}
  </div>
  <div class="empty" data-empty style="display:none">لا يوجد قسم يطابق بحثك.</div>
  <p class="foot">محتوى تعليمي لا يُغني عن تقييم مختص. الإصدار 2، 3 ديسمبر 2026.</p>
</main>
${homeScript}`;

fs.writeFileSync(path.join(ROOT,'index.html'),shell({build:1,title:'افهم النفسية',h1:'افهم النفسية',sub:'علم النفس والاضطرابات والسلوك بلغة واضحة',main:homeMain}));

/* ---------- section pages ---------- */
const ALLTOPIC=[];
const order=C.sections.map(s=>s.id);
fs.mkdirSync(path.join(ROOT,'sec'),{recursive:true});
C.sections.forEach((s,idx)=>{
  const nodes=s.nodes||[];
  const blocks=nodes.map(n=>n.n==='part'?{part:true,id:n.id,h:n.h}:n.n==='sec'?{id:n.id,label:n.label,h:n.h,nodes:n.items||[]}:{id:n.id||('b'+Math.random().toString(36).slice(2,7)),label:n.label||'',h:n.h||'',nodes:[n]});
  const topics=blocks.filter(b=>!b.part);
  const toc=blocks.map(b=>b.part?`<a class="toc-part" href="#${attr(b.id)}"><b>${esc(b.h)}</b></a>`:`<a href="${BASE}sec/${s.id}/${attr(b.id)}.html">
  <span class="n">${topics.indexOf(b)+1}</span>
  <span class="tx"><b>${esc(b.h||b.label)}</b><span class="sub">${esc((firstText(b.nodes)||'').slice(0,110))}</span></span>
</a>`).join('\n');

  const body=blocks.map((b,bi)=>{
    if(b.part) return `<section class="part-h" id="${attr(b.id)}"><h2>${esc(b.h)}</h2></section>`;
    const ti=topics.indexOf(b), prevB=topics[ti-1], nextB=topics[ti+1];
    const bnav=(prevB||nextB)?`<nav class="blk-nav" aria-label="التنقل بين مواضيع القسم">
  ${prevB?`<a href="${BASE}sec/${s.id}/${attr(prevB.id)}.html"><span class="lb">السابق</span><b>${esc(prevB.h||prevB.label)}</b></a>`:''}
  ${nextB?`<a href="${BASE}sec/${s.id}/${attr(nextB.id)}.html" class="nx"><span class="lb">التالي</span><b>${esc(nextB.h||nextB.label)}</b></a>`:''}
</nav>`:'';
    if(b.h||b.label){
      return `<section class="blk" id="${attr(b.id)}">
  ${b.label?`<div class="blk-eyebrow">${esc(b.label)}</div>`:''}
  ${b.h?`<h2>${esc(b.h)}</h2>`:''}
  <div class="prose">
${renderNodes(b.nodes,s.id)}
  </div>
  ${bnav}
</section>`;
    }
    return `<section class="blk" id="${attr(b.id)}"><div class="prose">${renderNodes(b.nodes,s.id)}</div>${bnav}</section>`;
  }).join('\n');

  const srcBlock=(s.sources&&s.sources.length)?`<section class="blk" id="refs">
  <div class="blk-eyebrow">مصادر</div>
  <div class="sources">${s.sources.map(x=>`<a href="${attr(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.t)}</a>`).join('')}</div>
</section>`:'';

  const prev=C.sections[idx-1], next=C.sections[idx+1];
  const pager=`<nav class="pager" aria-label="التنقل بين الأقسام">
  ${prev?`<a href="/p-oudq13o7z7f966dgwofy5pig/sec/${prev.id}.html"><span class="lb">السابق</span><b>${esc(prev.title)}</b></a>`:'<a class="ghost-link" href="#" aria-hidden="true" tabindex="-1"></a>'}
  ${next?`<a class="next" href="/p-oudq13o7z7f966dgwofy5pig/sec/${next.id}.html"><span class="lb">التالي</span><b>${esc(next.title)}</b></a>`:'<a class="ghost-link" href="#" aria-hidden="true" tabindex="-1"></a>'}
</nav>`;

  const main=`<main>
  <nav class="crumbs" aria-label="مسار"><a href="/p-oudq13o7z7f966dgwofy5pig/">افهم النفسية</a><span aria-hidden="true">/</span><span>${esc(s.title)}</span></nav>
  <div class="hero">
    <span class="ico">${svg(s.icon)}</span>
    <div>
      <h1>${esc(s.title)}</h1>
      <p>${esc(s.desc)}</p>
    </div>
  </div>
  <div class="sec-h"><h2>في هذا القسم</h2><span class="cnt">${topics.length} ${topics.length>4?'مواضيع':'موضوع'}</span></div>
  <div class="toc">
${toc}
  </div>
${body}
${srcBlock}
${pager}
  <p class="foot">محتوى تعليمي لا يُغني عن تقييم مختص. الإصدار 2، 3 ديسمبر 2026.</p>
</main>`;

  fs.writeFileSync(path.join(ROOT,'sec',s.id+'.html'),shell({title:s.title+' · افهم النفسية',back:'/p-oudq13o7z7f966dgwofy5pig/',h1:'افهم النفسية',sub:'علم النفس والاضطرابات والسلوك بلغة واضحة',main}));

  /* ---------- صفحة لكل عنصر: نفس النص بالحرف، بس في صفحة لوحده ---------- */
  const tdir=path.join(ROOT,'sec',s.id);
  fs.mkdirSync(tdir,{recursive:true});
  topics.forEach((b,ti)=>{
    const prevB=topics[ti-1], nextB=topics[ti+1];
    const eyebrow=b.label?`<div class="blk-eyebrow">${esc(b.label)}</div>\n`:'';
    const hh=b.h?`<h2>${esc(b.h)}</h2>\n`:'';
    const one=`<section class="blk" id="${attr(b.id)}">
${eyebrow}${hh}<div class="prose">
${renderNodes(b.nodes,s.id)}
</div>
</section>`;
    const pv=prevB?`<a href="${BASE}sec/${s.id}/${attr(prevB.id)}.html"><span class="lb">السابق</span><b>${esc(bTitle(prevB))}</b></a>`:'';
    const nx=nextB?`<a href="${BASE}sec/${s.id}/${attr(nextB.id)}.html" class="nx"><span class="lb">التالي</span><b>${esc(bTitle(nextB))}</b></a>`:'';
    const tnav=`<nav class="blk-nav" aria-label="التنقل بين مواضيع القسم">${pv}${nx}</nav>`;
    const tmain=`<main>
  <nav class="crumbs" aria-label="مسار"><a href="${BASE}">افهم النفسية</a><span aria-hidden="true">/</span><a href="${BASE}sec/${s.id}.html">${esc(s.title)}</a><span aria-hidden="true">/</span><span>${esc(bTitle(b))}</span></nav>
${one}
${tnav}
  <nav class="pager" aria-label="التنقل"><a class="ghost-link" href="#" aria-hidden="true" tabindex="-1"></a><a class="next" href="${BASE}sec/${s.id}.html"><span class="lb">القسم كامل</span><b>${esc(s.title)}</b></a></nav>
  <p class="foot">محتوى تعليمي لا يُغني عن تقييم مختص. الإصدار 2، 3 ديسمبر 2026.</p>
</main>`;
    fs.writeFileSync(path.join(tdir,b.id+'.html'),shell({title:bTitle(b)+' · '+s.title+' · افهم النفسية',back:BASE,h1:'افهم النفسية',sub:'علم النفس والاضطرابات والسلوك بلغة واضحة',main:tmain}));
    ALLTOPIC.push('sec/'+s.id+'/'+b.id+'.html');
  });
});

console.log('built index.html + '+C.sections.length+' section pages + '+ALLTOPIC.length+' topic pages');
console.log('TOPICS='+JSON.stringify(ALLTOPIC));
