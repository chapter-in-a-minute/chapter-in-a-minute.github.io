/* يستخرج كل محتوى تطبيق «افهم النفسية» من bundle الإنتاج إلى data/content.json
   بدون أي تغيير في النص: نفس النصوص حرفياً، مع تحويلها إلى عُقد دلالية. */
const fs=require('fs'), path=require('path');
const ROOT=path.join(__dirname,'..');
/* المسار: BUNDLE=/path/to/index-*.js node build/extract-content.js
   (الباندل القديم اتشال من الريبو بعد ما المحتوى اتنقل لـdata/content.json) */
const BUNDLE=process.env.BUNDLE||'/tmp/bundle.js';
if(!fs.existsSync(BUNDLE)) throw new Error('bundle not found: '+BUNDLE);
const bundle=fs.readFileSync(BUNDLE,'utf8');

const start=bundle.indexOf('y=[{id:`intro`');
const cut=bundle.indexOf('(0,v.createRoot)');
if(start<0||cut<0) throw new Error('markers not found');
const region=bundle.slice(start,cut);

const stub=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?(()=>''):stub,apply:()=>stub,has:()=>false,construct:()=>stub});
const S=(blocks,sources,note)=>({toc:blocks.map(b=>[b.id,b.label]).concat([['sources','مصادر']]),blocks,sources,note});
const pre=`
var o=(fn)=>()=>{const t={exports:{}};try{fn(t,t.exports)}catch(e){}return t.exports};
var c=__stub,f=__stub,g=__stub,_=__stub,v=__stub;
`;
const post=`
w.jsx=(type,props)=>({type,props});w.jsxs=w.jsx;w.Fragment='FRAG';
return {psy:Pe(), sections:y, map:we, sourcesRef:ne, facts:Me};
`;
const out=new Function('__stub','S',pre+region.replace(/^var\s+/,'')+post)(stub,S);

/* ---------- helpers ---------- */
const T=n=>{ if(n==null)return ''; if(typeof n==='string'||typeof n==='number')return String(n);
  if(Array.isArray(n))return n.map(T).join(''); if(n.props)return T(n.props.children); return ''; };
const C=n=>{ if(n==null)return []; if(Array.isArray(n))return n.flatMap(C); if(n.props)return [n]; return []; };
const kids=n=>n&&n.props?C(n.props.children):[];
const cls=n=>n&&n.props&&n.props.className?n.props.className:'';

/* ---------- psychopathy tree -> nodes ---------- */
function nodeFrom(n){
  if(!n||typeof n!=='object') return null;
  const t=n.type, p=n.props||{};
  if(t==='FRAG') return kids(n).map(nodeFrom).filter(Boolean);
  if(typeof t==='function'){
    const nm=t.name;
    if(nm==='E') return {n:'sec',id:p.id,label:p.label,h:p.heading,items:kids(n).map(nodeFrom).filter(Boolean).flat()};
    if(nm==='Ee') return {n:'callout',tone:p.tone||'note',title:p.title,text:T(p.children)};
    if(nm==='De') return {n:'myth',item:p.item};
    if(nm==='Oe') return {n:'quiz',items:p.items};
    if(nm==='Ne') return {n:'calc',rows:out.facts,vals:WHEEL};
    if(nm==='T') return null;
    return null;
  }
  const c=cls(n);
  if(t==='p') return c==='caption'?{n:'cap',text:T(p.children)}:{n:'p',text:T(p.children)};
  if(t==='blockquote') return {n:'quote',text:T(p.children)};
  if(t==='h3') return {n:'h3',text:T(p.children)};
  if(t==='table'){
    const head=[],rows=[];
    const walkRows=x=>{ for(const el of C(x)){ if(el.type==='tr'){ const cells=C(el.props.children).map(td=>T(td.props.children)); rows.push(cells);} else walkRows(el.props&&el.props.children); } };
    walkRows(p.children);
    return {n:'table',head:rows[0]||[],rows:rows.slice(1)};
  }
  if(t==='ol'||t==='ul'){
    const items=C(p.children).map(li=>li.props?li.props.children:null);
    if(c==='rows') return {n:'rows',items:items.map(it=>{
      const parts=C(it); const num=parts[0]?T(parts[0]):''; const div=parts[1];
      const kidsOf=div&&div.props?C(div.props.children):[];
      const b=kidsOf.find(x=>x&&x.type==='b'); const pp=kidsOf.find(x=>x&&x.type==='p');
      return {num:num,t:b?T(b.props.children):'',b:pp?T(pp.props.children):''};
    })};
    if(c==='steps') return {n:'steps',items:items.map(it=>T(it))};
    return {n:'steps',items:items.map(it=>T(it))};
  }
  if(t==='div'){
    if(c==='facts') return {n:'facts',items:C(p.children).map(d=>{
      const sp=C(d.props.children); return [T(sp[0]),T(sp[1])];
    })};
    if(c==='myths') return {n:'myths',items:C(p.children).map(d=>d.props?d.props.item:null).filter(Boolean)};
    if(c==='sources') return {n:'sources',items:C(p.children).map(d=>{
      const a=C(d.props&&d.props.children)[0]; return {t:T(a&&a.props&&a.props.children),u:a&&a.props?a.props.href:''};
    })};
    if(c==='calc') return {n:'calc',rows:out.facts};
    return kids(n).map(nodeFrom).filter(Boolean).flat();
  }
  if(t==='a') return {n:'link',text:T(p.children),u:p.href};
  if(t==='span'||t==='b'||t==='strong') return {n:'p',text:T(p.children)};
  return kids(n).map(nodeFrom).filter(Boolean).flat();
}

/* ---------- 9 data sections -> nodes ---------- */
function nodesFromBlocks(blocks){
  const nodes=[];
  for(const b of blocks){
    const meta={id:b.id,label:b.label,h:b.h};
    const before=nodes.length;
    switch(b.k){
      case 'text': {
        const nd={n:'text',p:b.p||[]};
        if(b.quote) nd.quote=b.quote;
        if(b.callout) nd.callout=b.callout;
        nodes.push(nd); break;
      }
      case 'facts': nodes.push({n:'facts',items:b.items,cap:b.cap}); break;
      case 'rows': nodes.push({n:'rows',items:b.items.map((x,i)=>({num:String(i+1),t:x.t,b:x.b})),cap:b.cap}); break;
      case 'cards': nodes.push({n:'cards',items:b.items,cap:b.cap}); break;
      case 'steps': nodes.push({n:'steps',items:b.items,cap:b.cap}); break;
      case 'table': nodes.push({n:'table',head:['',...(b.cols||[])],rows:(b.rows||[]).map(r=>[r[0],...r.slice(1)]),cap:b.note||b.cap}); break;
      case 'calc': nodes.push({n:'calc',rows:b.rows,vals:WHEEL}); break;
      case 'myths': nodes.push({n:'myths',items:b.items}); break;
      case 'quiz': nodes.push({n:'quiz',items:b.items}); break;
      default: throw new Error('unknown block kind '+b.k);
    }
    for(let i=before;i<nodes.length;i++) Object.assign(nodes[i],meta);
  }
  return nodes;
}

const WHEEL=[10,20,30,50,100,200,300,500,1000,5000,10000];
const ICONS={intro:'book',brain:'brain',personality:'person',psychopathy:'mask',disorders:'heart',why:'chat',child:'child',treatment:'pill',spiritual:'cross',skills:'shield'};

const sections=out.sections.map(s=>{
  const page=out.map[s.id];
  let nodes;
  if(page){ nodes=nodesFromBlocks(page.blocks); }
  else { nodes=nodeFrom(out.psy); }   /* قسم السيكوباتي مبني في الكود */
  const sec={id:s.id,icon:s.icon||ICONS[s.id],title:s.title,desc:s.desc,topics:s.topics,nodes};
  if(page&&page.sources&&page.sources.length) sec.sources=page.sources;
  if(page&&page.note) sec.note=page.note;
  return sec;
});

/* قسم السيكوباتي: عُقده جاية من الشجرة، فبنفصل المصادر جوه القسم زي باقي الأقسام */
const psySec=sections.find(s=>s.id==='psychopathy');
if(psySec){
  const flat=[];
  const push=x=>{ if(Array.isArray(x)) x.forEach(push); else if(x) flat.push(x); };
  push(psySec.nodes);
  psySec.nodes=flat;
}

const content={
  app:'افهم النفسية',
  sub:'علم النفس والاضطرابات والسلوك بلغة واضحة',
  cover:{src:'photos/door-cover.png',caption:'صورة توضيحية أنشئت لهذا التطبيق، وليست صورة شخص.'},
  version:'2',
  sections
};
fs.mkdirSync(path.join(ROOT,'data'),{recursive:true});
fs.writeFileSync(path.join(ROOT,'data','content.json'),JSON.stringify(content,null,1));

/* ---------- تقرير + بصمة نص ---------- */
function textOf(nodes){
  const parts=[];
  const walk=x=>{ if(Array.isArray(x)) return x.forEach(walk); if(!x||typeof x!=='object') return;
    for(const [k,v] of Object.entries(x)){ if(k==='n') continue;
      if(typeof v==='string'&&k!=='id'&&k!=='tone') parts.push(v);
      else if(typeof v==='number') parts.push(String(v));
      else if(Array.isArray(v)||typeof v==='object') walk(v);
    } };
  walk(nodes); return parts.join(' ');
}
const fp={};
for(const s of sections){ fp[s.id]=textOf(s.nodes).replace(/\s+/g,' ').trim(); }
fs.writeFileSync(path.join(ROOT,'build','fingerprint.json'),JSON.stringify(fp,null,1));
for(const s of sections) console.log(s.id, 'nodes='+s.nodes.length, 'chars='+fp[s.id].length, 'sources='+((s.sources||[]).length));
