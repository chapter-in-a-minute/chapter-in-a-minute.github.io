'use strict';

/* ---------- ٢٧ ديسمبر ٢٠٢٦: موضع التمرير في شاشة القراءة ----------
   القراءة بقت بتتمرر جوّه #br-scroll مش في النافذة، فكل قراءة/كتابة لموضع التمرير
   لازم تمر من هنا. من غير كده «متابعة القراءة» بترجّع أبونا لأول الصفحة،
   وتبديل التابات مايرجّعش لفوق، وشريط التقدّم وزر «أعلى الصفحة» مايشتغلوش. */
function scrollHost() {
    return document.getElementById('br-scroll') || document.scrollingElement || document.documentElement;
}
function getScrollY() {
    var s = scrollHost();
    return (s === document.scrollingElement || s === document.documentElement) ? (window.scrollY || 0) : (s.scrollTop || 0);
}
function setScrollY(y) {
    var s = scrollHost(); y = Math.max(0, y || 0);
    if (s === document.scrollingElement || s === document.documentElement) window.scrollTo(0, y);
    else s.scrollTop = y;
}
const HOME = '/' + (location.pathname.split('/')[1] || '') + '/';
const HUB = 'بيت أبويا';

/* lite mode: absent = unchanged behaviour */
const LITE = (typeof window !== 'undefined' && window.LITE) || null;
const DB = (LITE && LITE.base) || '';
const DU = u => DB + u;
const AP2BOOKS = 'gen,exo,dan,lev,num,de,jo,jdg,rut,sa1,sa2,ki1,ki2,chr1,chr2,ezr,neh,est,job,pro,ecc,isa,jer,lam,tob,jdt,esa,sng,wisdom,sir,bar,ezk,daa,hos,jol,amo,oba,jon,mic,nah,hab,zep,hag,zec,mal,mac1,mac2,psa,mat,mar,luk,joh,act,rom,co1,co2,gal,eph,php,col,th1,th2,ti1,ti2,tit,phm,heb,jas,pe1,pe2,jn1,jn2,jn3,jud,rev'.split(',');
const ap2Has = b => !!b && AP2BOOKS.indexOf(b.id) >= 0;

/* ٢٥ ديسمبر ٢٠٢٦ (أداء): v2.css الكامل (٩٩KB) مابيتحمّلش قبل أول محتوى — كان بيجوّع
   حزمة الإصحاح وخط الآية في نفس اللحظة. بيتحمّل بعد ما الآية تترسم، ولو المستخدم فتح
   إصحاح قبله بيتحمّل فورًا عشان القراية ما تستناش. */
function loadFullCss() {
    try {
        if (document.getElementById('v2full')) return;
        var l = document.createElement('link');
        l.id = 'v2full'; l.rel = 'stylesheet'; l.href = 'v2.css?v=chapter-20261225-0925';
        /* ٢٥ ديسمبر ٢٠٢٦: مكانه الأصلي في الترتيب — قبل ملفات الإصلاح (night-fix/ui-fix/wheels/…).
           لو حطيناه في الآخر بيبقى فوقهم ويلغي إصلاحاتهم (اتكشف بفرق بكسل في صفحة الإصحاح الليلي). */
        var first = null;
        var links = document.head.querySelectorAll('link[rel="stylesheet"], link[data-crit-fix]');
        for (var i = 0; i < links.length; i++) {
            if (/night-fix\.css/.test(links[i].getAttribute('href') || '')) { first = links[i]; break; }
        }
        if (first) document.head.insertBefore(l, first); else document.head.appendChild(l);
    } catch (e) { }
}
window.__pp = 0;
const $app = document.getElementById('app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const APP = 'إصحاح X دقيقة';
const APPX = 'إصحاح <span class="x">X</span> دقيقة';
const arsc = n => String(n);   // قرار أبونا (٤:٤٩): أرقام المراجع لاتينية — المحوّل اتلغى
const cleanQ = s => String(s || '').replace(/^[\s"'“”«»﴿﴾]+/, '').replace(/[\s"'“”«»﴿﴾]+$/, '');

// ---------- hero verse picker: a verse must stand on its own and carry hope ----------
const HV_CONN = new Set(['ثم','وأيضا','وأيضًا','لذلك','لأن','لأنه','لأنها','لأنهم','حينئذ','وكان','وكانت','وكانوا','وقال','وقالت','وقالوا','فقال','فقالت','فقالوا','وأجاب','فأجاب','وأجابت','وأجابوا','فلما','ولما','وبعد','فأجابوا','وفي','وأما','وإذا','فهو','فهي','فهذا','فهذه','فكان','فكانت','فصار','فصارت','فأخذ','فأخذت','فأتى','فجاء','فدخل','فخرج','فرفع','فأرسل','فأكل','فشرب','فمات','فصنع','فعمل','فكلم','فتكلم','فبارك','فأمر','فذهب','فرجع','فسار','فبنى','فغرس','فوضع','فأقام','فحمل','فأعطى','فرد','ففتح','فأغلق','فسجد','فصلى','فنادى','فصرخ','فبكى','فخاف','فعلم','فسمع','فرأى','فنظر','فتقدم','فسأل','فأمر','فبدأ','فانتهى','فحدث','فتمم','فأكمل']);
const HV_DESC = new Set(['الذي','التي','الذين','اللذين','كما','حسبما','حيث','إذ']);
const HV_POS = ['رحمة','رحيم','خلاص','مخلص','سلام','نور','حياة','فرح','رجاء','محبة','إيمان','قوة','حفظ','بركة','تبارك','تسبيح','سبحوا','كلمة الله','طاعة','اتكال','اتكل','مجده','أمين','صالح','حكمة','تعزية','يعزي','شفاء','استجاب','يستجيب','خلق','عطية','مواعيد','وعد'];
const HV_NEG = ['لعن','ملعون','دينونة','عذاب','هلاك','غضب','سخط','نقمة','حزن','موت','دم','سيف','ضربة','وباء','جحيم','نار','خطية','أثم','شر','هلك','سقط','خراب','دمار','قضاء','انتقام','حرب','قتل','ضيق','وبل','دود','ظلمة','عار','خزي','سجن'];
const hvRx = w => new RegExp('(^|[^\\u0621-\\u064A])(?:وال|فال|بال|كال|لل|ال|و|ف|ب|ل|ك)?' + w + '(?:هما|هم|هن|كما|كم|ها|نا|ه|ك|ي)?(?=$|[^\\u0621-\\u064A])');
const HV_POS_RX = HV_POS.map(hvRx), HV_NEG_RX = HV_NEG.map(hvRx);
const hvTerm = /[.:،؛…!?]$/;
const hvDemo = /(^|\s)(هذا|هذه|هؤلاء)(\s|$|[.:،؛])/;
const hvW = t => String(t).split(/\s+/).filter(Boolean).length;
const hvHead = t => (String(t).trim().split(/[\s:،؛.»«]/)[0] || '');
function hvMood(t) {
    const s = cleanQ(t);
    if (HV_POS_RX.some(r => r.test(s))) return 2;
    if (HV_NEG_RX.some(r => r.test(s))) return 0;
    return 1;
}
function hvTest(x, lo, hi, allowDemo, allowNoPunct) {
    const s = cleanQ(x && x.t || '');
    if (!s) return false;
    if (!(s.endsWith('.') || (allowNoPunct && !hvTerm.test(s)))) return false;
    const h = hvHead(s);
    if (HV_CONN.has(h) || HV_DESC.has(h)) return false;
    if (!allowDemo && hvDemo.test(s)) return false;
    const n = hvW(s);
    return n >= lo && n <= hi;
}
function hvPick(vs) {
    const c = (vs || []).filter(x => x && typeof x.t === 'string' && x.t.trim().length >= 25);
    if (!c.length) return null;
    const dots = c.filter(x => cleanQ(x.t).endsWith('.')).length;
    const noP = dots < 0.3 * c.length;
    const ok = c.filter(x => hvTest(x, 6, 28, false, noP));
    for (const want of [2, 1, 0]) { const f = ok.find(x => hvMood(x.t) === want); if (f) return f; }
    const rel = c.filter(x => hvTest(x, 5, 35, true, true));
    for (const want of [2, 1, 0]) { const f = rel.find(x => hvMood(x.t) === want); if (f) return f; }
    return c.find(x => cleanQ(x.t).endsWith('.')) || c[0] || null;
}
const ar = n => String(n);
const unar = s => String(s).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
// عزل الأرقام والمراجع اللاتينية داخل نص عربي (يمنع قلب المرجع)
const iso = t => '\u2066' + String(t) + '\u2069';
/* ٢٠٢٦-١٢-٢٠: العزل بقى للأرقام اللاتينية بس. الأرقام العربية-الهندية سليمة في RTL،
   وعزلها كان بيخلي المرجع «(٥: ٥، ٦، ١٣)» يتقلب لـ«5: 5.)» — والقوس كان بيتقفل في الناحية الغلط
   لأن العزل كان بيتطبق مرتين (isoNums جوه isoText) فبيطلع «⁦⁦…⁩…⁩». */
const ISO_RUN = /[0-9]+(?:\s*[:.\-–,\u060C\u061B]\s*[0-9]+)*/g;
/* ٢٠٢٦-١٢-٢٠: المرجع بين قوسين بيتعزل بأقواسه — القوس بره العزل بيتقلب في السياق العربي
   فيطلع «5: 5.)». المجموعة المسموحة جوه القوسين: أرقام لاتيني/عربي-هندي وفواصل ونقطتين. */
const ISO_PAREN = /\([\s0-9\u0660-\u0669:.\-–,\u060C\u061B]{1,60}\)/g;
const isoOnce = m => '\u2066' + m + '\u2069';
const isoNums = t => String(t).replace(ISO_RUN, isoOnce);
const isoText = h => String(h).split(/(<[^>]*>)/).map(seg => {
    if (seg.charAt(0) === '<') return seg;
    if (seg.indexOf('\u2066') >= 0) return seg;
    const withParen = seg.replace(ISO_PAREN, isoOnce);
    if (withParen !== seg) return withParen;   /* الأقواس جوه العزل خلاص — مفيش طبقة تانية */
    return withParen.replace(ISO_RUN, isoOnce);
}).join('');
const norm = s => String(s).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي');
// ---------- source-tag cleanup (render time) ----------
// The delivered tafsir/fathers data still carries the source's own footnote and
// verse-range tags: [12], [9 - 12], [7.], [6، 8 - 11], [١ - ٢], [29ـ 32], [(1)],
// [3 LXX], [[4]]. They are stripped as the data is read into the app, so the
// stored JSON stays exactly as delivered and a later data fix cannot bring them back.
// Bracketed prose such as [أو حرفيا ليكن الآن] is left alone.
// A footnote text that names a source: Latin citation wording, an Arabic
// bibliographic word, or a volume/page marker, and short enough to be a citation.
const SRC_LAT = /\b(?:hom|Hom|Sermons|In [A-Z]|Ephes|vol|PG|PL|Lexicon|Catena|Comm|Orat|Ep|Serm)\b/;
const SRC_ARB = /(?:المؤلف|المصدر|المرجع|دار |طبعة|مطبعة|مجلة|صحيفة)/;
const SRC_PAGE = /(?:\bص|\bج|ص\.|ج\.)\s?[\u0660-\u0669\d]{1,4}/;
function srcIsCite(t) {
    t = String(t || '').trim();
    if (t.length < 3 || t.length > 150) return false;
    if (t.indexOf('\n') >= 0) return false;
    if (!/[.،]$/.test(t)) return false;
    if ((t.match(/[\u0600-\u06FF]+/g) || []).length > 14) return false;
    return SRC_LAT.test(t) || SRC_ARB.test(t) || SRC_PAGE.test(t);
}
const SRC_TAGS = [
    /\[\[(?=[^\[\]]*\d)[^\[\]]{0,16}\]\]/g,
    /\[\(\s*[\d٠-٩]{1,3}\s*\)\]/g,
    /\[[\d٠-٩][\d٠-٩\s\-–—ـ،,.:؛]{0,40}\]/g,
    /\[[\d٠-٩]{1,3}\s+[A-Za-z]{1,6}\]/g,
    /\[[عص]\s?[\d٠-٩]{1,3}(?:\s*[-–—:،,]+\s*(?:[عص]\s?)?[\d٠-٩]{1,3})*\]/g,
    /\[[\d٠-٩]{1,3}\s+ب\]/g,
    /\[[\d٠-٩]{1,3}\s+الخ\]/g
];
function cleanSrc(s) {
    if (typeof s !== 'string') return s;
    let t = s;
    for (const re of SRC_TAGS) t = t.replace(re, '');
    return t.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+([.،؛:!؟»)"'])/g, '$1').replace(/[ \t]+$/gm, '');
}
function extractCites(text, table) {
    if (typeof text !== 'string') return text;
    return text.replace(/\[(\d{1,4})\]([^[]*)/g, (m, n, body) => {
        if (!srcIsCite(body)) return m;
        table[n] = body.trim();
        return '@@S' + n + '@@';
    });
}
const ATTRIB = /^\s*(?:القديس|القديسة|العلامة|الأب|المطران|البابا|الأنبا|القمص|المعلم|الشماس)\s+[^.\n]{2,45}\.\s*$/;
function sanitizeCh(c) {
    const T = {}, A = {};
    const collect = v => {
        if (typeof v !== 'string') return;
        const re = /\[(\d{1,4})\]([^[]*)/g;
        let m;
        while ((m = re.exec(v))) if (srcIsCite(m[2])) T[m[1]] = m[2].trim();
    };
    const attribs = v => {
        if (typeof v !== 'string') return;
        let last = null;
        for (const par of v.split(/\n\n+/)) {
            const ms = par.match(/\[(\d{1,4})\]/g);
            if (ms) last = ms[ms.length - 1].replace(/[^0-9]/g, '');
            else if (last && ATTRIB.test(par)) A[last] = par.trim().replace(/\.\s*$/, '');
        }
    };
    const walk = f => { (c.secs || []).forEach(s => f(s.p)); (c.pts || []).forEach(p => f(p.t)); if (c.jb) Object.values(c.jb).forEach(f); f(c.p); };
    walk(collect); walk(attribs);
    for (const k in A) T[k] = T[k] ? A[k] + '، ' + T[k] : A[k];
    const conv = v => {
        if (typeof v !== 'string') return v;
        let last = null;
        const out = [];
        for (const par of v.split(/\n\n+/)) {
            const ms = par.match(/\[(\d{1,4})\]/g);
            if (ms) last = ms[ms.length - 1].replace(/[^0-9]/g, '');
            if (last && A[last] && ATTRIB.test(par) && par.trim() === A[last] + '.') continue;
            if (!ms && ATTRIB.test(par)) continue;
            out.push(par.replace(/\[(\d{1,4})\]([^[]*)/g, (m, n, body) => (srcIsCite(body) ? '' : m))
                .replace(/\[(\d{1,4})\]/g, (m, n) => (T[n] ? '@@S' + n + '@@' : m)));
        }
        return out.join('\n\n');
    };
    const x = v => cleanSrc(conv(v));
    if (c.secs) c.secs = c.secs.map(s => Object.assign({}, s, { t: cleanSrc(s.t), p: x(s.p), r: cleanSrc(s.r) }));
    if (c.fq) c.fq = c.fq.map(q => Object.assign({}, q, { q: cleanSrc(q.q), src: cleanSrc(q.src), who: cleanSrc(q.who) }));
    if (c.pts) c.pts = c.pts.map(p => Object.assign({}, p, { t: x(p.t), a: cleanSrc(p.a), b: cleanSrc(p.b) }));
    if (c.jb) c.jb = Object.fromEntries(Object.entries(c.jb).map(([k, v]) => [k, x(v)]));
    if (c.p) c.p = x(c.p);
    c._src = T;
    return c;
}
const ICONS = [
    [/محرق|نار|يوقد|لهيب/, '🔥'], [/ذبيح|ذبح|فداء|كفار|تكفير|صليب|افتد/, '✝️'], [/(^|[^ء-ي])(ال|و|ب|ف|ل|ك|وب|ول|فب|فل|بال|وال|لل|فال|كال)?دم(اء|ه|ها|ك|كم|نا|هم)?([^ء-ي]|$)/, '🩸'],
    [/صلا|دعا|صرخ|نداء|يسلم/, '🙏'], [/روح|حمام|طير|يمام/, '🕊️'], [/ملك|عرش|مملك/, '👑'],
    [/كاهن|كهنو|هارون|لاوي/, '🕯️'], [/خيمة|مسكن|هيكل|مقدس|تابوت|مذبح/, '⛪'],
    [/عهد|ميثاق|شريع|فرائض|وصايا|وصية|ناموس|فريضة/, '📜'], [/قضاء|حكم|عدل|دينونة/, '⚖️'],
    [/خطي|شرير|اثم|تجديف|عصا|معصية/, '⚠️'], [/توب|رجوع|رجع/, '↩️'], [/برك|بارك|مطر|غلة|خصب/, '🌿'],
    [/خبز|فطير|مائدة|طعام|اكل|تقدمة|قربان|دقيق|المن/, '🍞'], [/زيت|دهن|مسحة/, '🫒'],
    [/ماء|مياه|بحر|نهر|اغتسل|غسل|يغسل/, '💧'], [/نور|ضياء|منارة|سرج/, '💡'], [/سبت|راحة/, '🌅'],
    [/عيد|هتاف|بوق|احتفال/, '📯'], [/سماء|نجم|شمس|قمر/, '🌟'], [/ارض|جبل|برية|صحراء|وعد/, '⛰️'],
    [/شعب|جماعة|بني اسرائيل|اسباط|سبط|عشيرة|رئيس|شيخ/, '👥'], [/قلب|محب|احب/, '❤️'], [/ملاك/, '😇'],
    [/امراة|زوج|ولد|ابن|بنت|نسل|ولادة|حبل/, '👶'], [/موت|مات|رجم|قبر|قتل/, '🌑'],
    [/برص|طهارة|طاهر|نجس|مرض/, '🧼'], [/احص|عد |محاسب|جيش|حرب|قتال|سيف/, '⚔️'], [/غنم|بقر|ثور|كبش|حيوان|بهائم|ضان/, '🐑'],
];
const iconFor = t => { const n = norm(t); for (const [re, ic] of ICONS) if (re.test(n)) return ic; return '📖'; };
const TABS = [['text', 'النص'], ['readin', 'تُقرأ في'], ['bg', 'الخلفية'], ['pts', 'النقاط'], ['tafsir', 'التفسير'], ['fathers', 'الآباء'], ['apolo', 'دفاعيات'], ['apold', 'عقيدة'], ['app', 'التطبيق']];
const SVGI = (p) => '<svg class="ti" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
const TAB_ICON = {
  text: SVGI('<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5C9.5 18 6.5 18 4 19z"/><path d="M12 6v13.5"/>'),
  bg: SVGI('<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>'),
  pts: SVGI('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>'),
  tafsir: SVGI('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
  sum: SVGI('<path d="M5 6h14M5 11h14M5 16h9"/>'),
  fathers: SVGI('<path d="M12 3v18M6 9h12"/>'),
  apolo: SVGI('<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/>'),
  apold: SVGI('<path d="M7 4h9a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z"/><path d="M9.5 9h5M9.5 13h5"/>'),
  app: SVGI('<path d="M12 21V11"/><path d="M12 11c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5z"/><path d="M12 14c0-3-2.2-5-5.5-5 0 3 2.2 5 5.5 5z"/>')
};
const BTAB_ICON = {
  ch: SVGI('<path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M9 9h6M9 13h6"/>'),
  intro: SVGI('<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".6"/>'),
  summary: SVGI('<path d="M5 6h14M5 11h14M5 16h9"/>'),
  apolo: TAB_ICON.apolo, apold: TAB_ICON.apold
};
const ACT_ICON = {
  copy: SVGI('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  hl: SVGI('<path d="m4 20 4-1 10-10-3-3L5 16z"/><path d="m14 7 3 3"/>'),
  share: SVGI('<path d="M12 15V3"/><path d="m8 7 4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
  pt: SVGI('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>'),
  tf: TAB_ICON.tafsir
};
const IC_LH = SVGI('<path d="M4 6h16M4 12h16M4 18h16"/>');
const IC_EYE = SVGI('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>');
const IC_SND = SVGI('<path d="M4 9v6h3l4 3.5V5.5L7 9z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18 6a8.5 8.5 0 0 1 0 12"/>');
const IC_SNDOFF = SVGI('<path d="M4 9v6h3l4 3.5V5.5L7 9z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/>');
const IC_KJV = SVGI('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5a14 14 0 0 1 0 17a14 14 0 0 1 0-17"/>');
const lhLabel = () => IC_LH + '<span>تباعد ' + ar(lhIdx + 1) + '/' + ar(LHS.length) + '</span>';
const navCard = (href, dir, cap, n) => '<a class="btn nav navc ' + dir + '" href="' + href + '"><i class="navi">' + (dir === 'nx' ? '‹' : '›') + '</i><span class="navt"><small>' + cap + '</small>الإصحاح ' + ar(n) + '</span></a>';
/* أسفار عقائدها مش تتعرض لحد تأكيد النسبة (طلب أبونا ١٧ ديسمبر ٢٠٢٦ — متى v3) */
const AP_DOC_HIDDEN = [];
/* عدد الإصحاحات = أرقام الإصحاحات المختلفة (أستير فيها «١٠ب تتمة» بنفس الرقم، فما تتعدّش إصحاح زيادة) */
const chTotal = b => new Set((b.ch || []).map(c => c.n)).size;
const BOOK_TABS = [['ch', 'الإصحاحات'], ['overview', 'مقدمة']];   /* دمج «المقدمة» و«الملخص» في تاب واحد (قرار أبونا ١٧ ديسمبر ٢٠٢٦) */
/* الوضع الجديد (قرار أبونا ١٦ ديسمبر ٢٠٢٦): الإصحاح اللي فيه p و bg بيعرض ٣ تابات بس
   بالترتيب: الخلفية ← النقاط ← التفسير. باقي التابات بتتشال. */
const isNewMode = ch => !!(ch && ch.p);
/* التفسير من حزم المزامنة المضغوطة. */
const TAFSIR_FULL = {}, TAFSIR_STATE = {};
const TAFSIR_SPLIT = { act: 1, amo: 1, bar: 1, chr1: 1, chr2: 1, co1: 1, co2: 1, col: 1, dan: 1, de: 1, ecc: 1, eph: 1, est: 1, exo: 1, ezk: 1, ezr: 1, gal: 1, gen: 1, hab: 1, hag: 1, heb: 1, hos: 1, isa: 1, jas: 1, jdg: 1, jdt: 1, jer: 1, jn1: 1, jn2: 1, jn3: 1, jo: 1, job: 1, joh: 1, jol: 1, jon: 1, jud: 1, ki1: 1, ki2: 1, lam: 1, lev: 1, luk: 1, mac1: 1, mac2: 1, mal: 1, mar: 1, mat: 1, mic: 1, nah: 1, neh: 1, num: 1, oba: 1, pe1: 1, pe2: 1, phm: 1, php: 1, pro: 1, psa: 1, rev: 1, rom: 1, rut: 1, sa1: 1, sa2: 1, sir: 1, sng: 1, th1: 1, th2: 1, ti1: 1, ti2: 1, tit: 1, tob: 1, wisdom: 1, zec: 1, zep: 1 };   /* كل الأسفار بتتقرأ إصحاح بإصحاح (قرار أبونا ١٧ ديسمبر ٢٠٢٦) */
const TF_CH = {}, TF_CH_STATE = {}, TF_CH_PROM = {};
async function getTafsirCh(b, key) {
  const k = b.id + ':' + key;
  if (TF_CH_STATE[k] === 'ok' || TF_CH_STATE[k] === 'missing') return TF_CH[k];
  if (TF_CH_STATE[k] === 'loading') return undefined;
  TF_CH_STATE[k] = 'loading';
  try {
    const bm = await bundleGet('tafsir', b.id);
    if (bm && bm[key]) { TF_CH[k] = bm[key]; TF_CH_STATE[k] = 'ok'; return TF_CH[k]; }
    throw new Error('chapter commentary unavailable');
  } catch (e) { TF_CH_STATE[k] = 'missing'; return undefined; }
}
function tafsirArr(b, key) {
  if (!TAFSIR_SPLIT[b.id]) return TAFSIR_FULL[b.id];
  const k = b.id + ':' + key;
  if (TF_CH_STATE[k] === 'ok') return [TF_CH[k]];
  if (TF_CH_STATE[k] === 'missing') return Array.isArray(TAFSIR_FULL[b.id]) ? TAFSIR_FULL[b.id] : undefined;
  if (TF_CH_STATE[k] === undefined) {
    TF_CH_PROM[k] = getTafsirCh(b, key);
    TF_CH_PROM[k].then(() => { if (curTab === 'tafsir') viewChapter(b, key, true); });
  }
  return undefined;
}
async function getTafsirFull(b) {
  if (TAFSIR_STATE[b.id] === 'ok' || TAFSIR_STATE[b.id] === 'missing') return TAFSIR_FULL[b.id];
  if (TAFSIR_STATE[b.id] === 'loading') return undefined;
  TAFSIR_STATE[b.id] = 'loading';
  try {
    const bd = await bundleGet('tafsir', b.id);
    if (bd) { const arr = Array.isArray(bd) ? bd : Object.keys(bd).map(x => bd[x]); TAFSIR_FULL[b.id] = arr; TAFSIR_STATE[b.id] = 'ok'; return arr; }
    throw new Error('book commentary unavailable');
  } catch (e) {
    TAFSIR_STATE[b.id] = 'error';
    return undefined;
  }
}
/* الموسوعة الكنسية (قرار أبونا ١٦ ديسمبر ٢٠٢٦): تاب فرعي جوه «التفسير».
   البيانات: data/enc-map.json (فهرس) + data/enc-<code>-<part>.json لكل جزء. */
let encSub = 'tf';
const ENC_MAP = { state: undefined, data: null };
const ENC_PARTS = {}, ENC_PSTATE = {};
/* ٢٢ ديسمبر ٢٠٢٦: وعد واحد للتحميل الجاري — أي نداء أثناء التحميل يستنى نفس الوعد
   بدل ما يرجع فاضي فورًا، عشان إعادة الرسم بعد وصول الفهرس متتسجلهاش رسمة قديمة. */
let ENC_MAP_P = null;
async function getEncMap() {
  if (ENC_MAP.state === 'ok' || ENC_MAP.state === 'missing') return ENC_MAP.data;
  if (ENC_MAP_P) return ENC_MAP_P;
  ENC_MAP.state = 'loading';
  ENC_MAP_P = (async () => {
    try {
      const j = await bundleGet('enc', 'map');
      if (!j) throw new Error('encyclopedia index unavailable');
      ENC_MAP.data = j; ENC_MAP.state = 'ok'; return j;
    } catch (e) { ENC_MAP.state = 'missing'; return undefined; }
  })();
  return ENC_MAP_P;
}
async function getEncPart(code, part) {
  const key = code + '-' + part;
  if (ENC_PSTATE[key] === 'ok' || ENC_PSTATE[key] === 'missing') return ENC_PARTS[key];
  if (ENC_PSTATE[key] === 'loading') return undefined;
  ENC_PSTATE[key] = 'loading';
  try {
    const j = await bundleGet('enc', 'enc-' + key);
    if (!Array.isArray(j)) throw new Error('bad shape');
    ENC_PARTS[key] = j; ENC_PSTATE[key] = 'ok'; return j;
  } catch (e) { ENC_PSTATE[key] = 'missing'; return undefined; }
}
/* تاب الموسوعة يظهر بس للسفار اللي لسه ليها داتا في enc-map (قرار أبونا ١٧ ديسمبر ٢٠٢٦):
   السفار اللي اتنقلت للموسوعة الجديدة بتتشال من الفهرس القديم، فمينفعش يفضل تاب فاضي. */
const encHasBook = b => !!(ENC_MAP.state === 'ok' && ENC_MAP.data && ENC_MAP.data.books && ENC_MAP.data.books[b.id]);
/* تشغيل بعد أول رسم ووقت الخمول — عشان الباندلات التقيلة ما تزاحمش فتح الإصحاح */
function afterPaintEnc(fn) {
  const run = () => { try { fn(); } catch (e) { } };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2500 });
  else setTimeout(run, 1200);
}
const subTabBar = (b, cnum, key) => {
  const vk = (key != null ? key : cnum);
  /* ٢١ ديسمبر ٢٠٢٦ (أداء): فهرس الموسوعة/باندل enc (~٧.٦MB) كان بيتطلب وقت رسم الإصحاح نفسه،
     فمرقس ١٥ كان بيقعد دقايق. دلوقتي بيتأجل لبعد أول رسم ووقت الخمول،
     والتاب يظهر لما يوصل (إعادة رسم واحدة). المحتوى زي ما هو. */
  if (ENC_MAP.state === undefined) afterPaintEnc(() => getEncMap().then(() => { if (curTab === 'tafsir') viewChapter(b, vk, true); }));
  if (KH_MAP.state === undefined) getKhMap().then(() => { if (curTab === 'tafsir') viewChapter(b, vk, true); });
  const hasEnc = encHasBook(b);
  if (!hasEnc && encSub === 'enc') encSub = 'tf';
  if (encSub === 'kh') encSub = 'tf';
  /* تاب «شروح الآباء» اتشال (قرار أبونا ١٧ ديسمبر ٢٠٢٦): التفسير بيفتح على المحتوى مباشرة،
     والموسوعة الكنسية بس هي اللي بتفضل تاب فرعي. لو مفيش موسوعة للسفر مفيش شريط تابات خالص. */
  if (!hasEnc) return '';
  return '<div class="subtabs" role="tablist">'
    + `<button class="sbtn${encSub === 'enc' ? ' on' : ''}" data-subtab="enc" role="tab">الموسوعة الكنسية</button>`
    + '</div>';
};
function encBody(b, ch, cnum, chkey) {
  const mp = ENC_MAP.data;
  if (ENC_MAP.state !== 'ok') {
    if (ENC_MAP.state === undefined || ENC_MAP.state === 'loading') {
      /* ٢١ ديسمبر ٢٠٢٦ (أداء): encBody بيتنده مع كل رسم لتاب التفسير، فكان بيسحب enc.json.gz (~٧.٦MB)
         قبل ما التفسير يظهر أصلًا. دلوقتي التحميل يتأجل لبعد أول رسم، والصندوق ما يظهرش
         إلا لو المستخدم فتح شريحة «الموسوعة» بنفسه. إعادة رسم واحدة لما الفهرس يوصل. */
      afterPaintEnc(() => getEncMap().then(() => { if (curTab === 'tafsir') viewChapter(b, chkey, true); }));
      return encSub === 'enc' ? '<div class="box tfload"><b>بنحمّل الموسوعة الكنسية…</b></div>' : '';
    }
    return '<div class="box">تعذّر تحميل فهرس الموسوعة الكنسية. حاول مرة أخرى بعد قليل.</div>';
  }
  const miss = Array.isArray(mp.missing_from_source) ? mp.missing_from_source : [];
  const info = (mp.books || {})[b.id];
  if (miss.indexOf(b.id) >= 0 || !info) return '<div class="box">هذا السفر غير متوفر في المصدر.</div>';
  /* ٢١ ديسمبر ٢٠٢٦: ممنوع fallback أعمى لأول نطاق — كان بيقرا نص كتاب/إصحاح تاني بصمت */
  const rng = (info.ranges || []).find(r => cnum >= r.from && cnum <= r.to) || null;
  /* ٢١ ديسمبر ٢٠٢٦: رسالتين مختلفتين — السفر مالوش مدخل خالص ≠ الإصحاح ده مالوش مدخل */
  /* ٢١ ديسمبر ٢٠٢٦: الصندوق يظهر بس لما الإصحاح المعروض هو نفسه اللي مالوش مدخل —
     قبل كده كان بيطلع صندوق «لا يوجد مدخل» جوه إصحاح فيه أقسام فعلًا (مار ١٥) */
  const isShownCh = String(cnum) === String(chkey);
  if (!rng) return isShownCh ? '<div class="box">لا يوجد مدخل لهذا الإصحاح في الموسوعة.</div>' : '';
  const key = b.id + '-' + rng.part;
  if (ENC_PSTATE[key] !== 'ok') {
    /* ٢١ ديسمبر ٢٠٢٦: نفس السبب — الشرط `tfInterp === 'enc'` كان بيمنع إعادة الرسم لما تكون
       المجموعة المختارة مجموعة تانية بتحتوي «enc» في مفاتيحها، فيفضل صندوق التحميل عالق
       جنب محتوى جاهز (مار ١٥ · أعمال ١). */
    if (ENC_PSTATE[key] === undefined) getEncPart(b.id, rng.part).then(() => { if (curTab === 'tafsir') viewChapter(b, ck(ch), true); });
    if (ENC_PSTATE[key] === 'missing') return '<div class="box">هذا السفر غير متوفر في المصدر.</div>';
    return '<div class="box tfload"><b>بنحمّل الموسوعة الكنسية…</b></div>';
  }
  const part = ENC_PARTS[key] || [];
  const entry = part.find(x => String(x.n) === String(cnum) && (x.k || null) === (ch.k || null)) || part.find(x => String(x.n) === String(cnum));
  const SEC = (entry && entry.sections) || [];
  if (!SEC.length) return isShownCh ? '<div class="box">لا يوجد مدخل للموسوعة في هذا الإصحاح.</div>' : '';
  return '<div class="encwrap"><input class="find" data-find="enc" placeholder="ابحث في الموسوعة الكنسية" aria-label="بحث في الموسوعة الكنسية"><div class="tfs">'
    + SEC.map(sc => {
      const h = String(sc.h || '').trim();
      const vs = String(sc.verses || '').trim();
      const paras = String(sc.t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${refsHTML(x)}</p>`).join('');
      const src = String(sc.src || '').trim();
      const ds = esc([h, vs, String(sc.t || '')].join(' '));
      return `<section class="tfsec" data-s="${ds}">`
        + (h ? `<h3 class="tfh" dir="auto">${esc(h)}</h3>` : '')
        + (vs ? `<p class="summeta"><span class="sumvs">الآيات ${esc(vs)}</span></p>` : '')
        + paras
        + (src ? `<p class="encsrc"><bdi dir="auto">${esc(src)}</bdi></p>` : '')
        + '</section>';
    }).join('')
    + '</div></div>';
}
/* خلفيات الكتاب المقدس (قرار أبونا ١٧ ديسمبر ٢٠٢٦): تاب فرعي جوه «التفسير».
   البيانات: data/khelfa-map.json (فهرس) + data/khelfa-<bookId>.json لكل سفر.
   الأنواع التسعة بالحرف زي ما أبونا سمّاها، والفلتر بيفلتر الكروت. */
const KH_MAP = { state: undefined, data: null };
const KH_FULL = {}, KH_STATE = {};
let khCat = 'all';
const KH_CATS = ['لغوية', 'تاريخية', 'جغرافية', 'بيئية', 'قانونية', 'دينية', 'اجتماعية', 'سياسية', 'تجارية'];
async function getKhMap() {
  if (KH_MAP.state === 'ok' || KH_MAP.state === 'missing') return KH_MAP.data;
  if (KH_MAP.state === 'loading') return undefined;
  KH_MAP.state = 'loading';
  try {
    KH_MAP.data = await bundleGet('khelfa-map', 'map');
    if (!KH_MAP.data) throw new Error('background index unavailable');
    KH_MAP.state = 'ok'; return KH_MAP.data;
  } catch (e) { KH_MAP.state = 'missing'; return undefined; }
}
async function getKhelfa(b) {
  if (KH_STATE[b.id] === 'ok' || KH_STATE[b.id] === 'missing') return KH_FULL[b.id];
  if (KH_STATE[b.id] === 'loading') return undefined;
  KH_STATE[b.id] = 'loading';
  try {
    const j = await bundleGet('khelfa', b.id);
    if (!Array.isArray(j)) throw new Error('bad shape');
    KH_FULL[b.id] = j; KH_STATE[b.id] = 'ok'; return j;
  } catch (e) { KH_STATE[b.id] = 'missing'; return undefined; }
}
/* الملخص التفسيري (قرار أبونا ١٦ ديسمبر ٢٠٢٦): data/sum-<bookId>.json بيتحمّل مرة واحدة lazy،
   والتاب بيظهر بس لو الملف موجود فعلًا — مفيش تاب فاضي ولا رسالة «قريبًا». */
const SUM_FULL = {}, SUM_STATE = {}, SUM_WORK = {};
function getSum(b) {
  if (SUM_WORK[b.id]) return SUM_WORK[b.id];
  if (SUM_STATE[b.id] === 'ok' || SUM_STATE[b.id] === 'missing') return SUM_FULL[b.id];
  SUM_STATE[b.id] = 'loading';
  SUM_WORK[b.id] = (async () => {
    try {
      const j = await bundleGet('sum', b.id);
      if (!Array.isArray(j)) throw new Error('bad shape');
      SUM_FULL[b.id] = j; SUM_STATE[b.id] = 'ok'; return j;
    } catch (e) { SUM_STATE[b.id] = 'missing'; return undefined; }
    finally { delete SUM_WORK[b.id]; }
  })();
  return SUM_WORK[b.id];
}
/* زر «النقاط» مخفي بأمر أبونا (٦:٠٩ م: «في تطبيق اصحاح الغي زر النقاط لا داعي له»).
   سويتش «مختصر ⇄ مفصّل» جوه فرع النقاط سايب زي ما هو — بيشتغل بس لو التاب رجع يومًا. */
const NEW_TABS = [['text', 'النص'], ['bg', 'الخلفية'], ['tafsir', 'التفسير']];
/* الخلفيات الموسّعة (قرار أبونا ١٦ ديسمبر ٢٠٢٦): data/bg-<bookId>.json فيه خلفية يهودية/يونانية/جغرافية.
   بيتحمّل lazy، ولو الملف 404 أو الأقسام فاضية التاب بيفضل زي ما هو. */
const BG_FULL = {}, BG_STATE = {}, BG_WORK = {};
function getBgFull(b) {
  if (BG_WORK[b.id]) return BG_WORK[b.id];
  if (BG_STATE[b.id] === 'ok' || BG_STATE[b.id] === 'missing') return BG_FULL[b.id];
  BG_STATE[b.id] = 'loading';
  BG_WORK[b.id] = (async () => {
    try {
      const j = await bundleGet('bg', b.id);
      if (!Array.isArray(j)) throw new Error('bad shape');
      BG_FULL[b.id] = j; BG_STATE[b.id] = 'ok'; return j;
    } catch (e) { BG_STATE[b.id] = 'missing'; return undefined; }
    finally { delete BG_WORK[b.id]; }
  })();
  return BG_WORK[b.id];
}
const bgEntry = (bid, ch, key) => {
  const arr = bid && Array.isArray(BG_FULL[bid]) ? BG_FULL[bid] : null;
  if (!arr) { const kk0 = String(key != null ? key : (ch && (ch.k != null ? ch.k : ch.n)));
    return (TIDX.bg && TIDX.bg[bid] && TIDX.bg[bid][kk0]) ? { k: kk0, _idx: 1 } : null; }
  if (!ch) return null;
  /* مفتاح الإصحاح هو الهوية: '3' أو '3b' للتتمة. إصحاح التتمة ما يورثش خلفية الأصلي
     (ده كان بيعرض نفس الكروت مرتين في دانيال ٣ وأستير ١٠). */
  const kk = String(key != null ? key : (ch.k != null ? ch.k : ch.n));
  return arr.find(x => String(x.k != null ? x.k : x.n) === kk) || null;
};
const tabsFor = (ch, hasApO, hasApD, hasReadIn, bid, key) => {
  /* تاب الخلفية بيظهر بس للإصحاح اللي عنده مدخل bg فعلاً (قرار أبونا ١٦ ديسمبر) */
  let base = isNewMode(ch) ? NEW_TABS.filter(([v]) => v !== 'bg' || !!bgEntry(bid, ch, key))
    : TABS.filter(([v]) => (v !== 'bg' || (ch && ch.jb)) && (v !== 'readin' || hasReadIn) && (v !== 'apolo' || hasApO) && (v !== 'apold' || hasApD));
  if (bid && (SUM_STATE[bid] === 'ok' || (TIDX.sum && TIDX.sum[bid] && TIDX.sum[bid].length))) {
    const at = base.findIndex(t => t[0] === 'tafsir');
    base = base.slice();
    base.splice(at < 0 ? base.length : at, 0, ['sum', 'ملخص']);
  }
  return base.concat(hasApO ? [['apolo', 'دفاعيات']] : [], (hasApD && AP_DOC_HIDDEN.indexOf(bid) < 0) ? [['apold', 'عقيدة']] : []);
};

// ---------- verse references ----------
const ABBR = {
    'تك': 'gen', 'تكوين': 'gen', 'خر': 'exo', 'خروج': 'exo', 'لا': 'lev', 'لاويين': 'lev', 'عد': 'num', 'عدد': 'num',
    'تث': 'de', 'تثنية': 'de', 'يش': 'jo', 'يشوع': 'jo', 'قض': 'jdg', 'قضاة': 'jdg', 'را': 'rut', 'راعوث': 'rut',
    'أي': 'job', 'ايوب': 'job', 'مز': 'psa', 'مزامير': 'psa', 'أم': 'pro', 'امثال': 'pro', 'جا': 'ecc', 'جامعة': 'ecc',
    'نش': 'sng', 'إش': 'isa', 'اشعياء': 'isa', 'إر': 'jer', 'ارميا': 'jer', 'مرا': 'lam', 'مراثي': 'lam',
    'حز': 'ezk', 'حزقيال': 'ezk', 'دا': 'dan', 'دانيال': 'dan', 'هو': 'hos', 'هوشع': 'hos', 'يؤ': 'jol', 'يوئيل': 'jol',
    'عا': 'amo', 'عاموس': 'amo', 'عو': 'oba', 'عوبديا': 'oba', 'يون': 'jon', 'يونان': 'jon', 'مي': 'mic', 'ميخا': 'mic',
    'نا': 'nah', 'ناحوم': 'nah', 'حب': 'hab', 'حبقوق': 'hab', 'صف': 'zep', 'صفنيا': 'zep', 'حج': 'hag', 'حجاي': 'hag',
    'زك': 'zec', 'زكريا': 'zec', 'ملا': 'mal', 'ملاخي': 'mal',
    'مت': 'mat', 'متى': 'mat', 'مر': 'mar', 'مرقس': 'mar', 'لو': 'luk', 'لوقا': 'luk', 'يو': 'joh', 'يوحنا': 'joh',
    'أع': 'act', 'اعمال': 'act', 'رو': 'rom', 'رومية': 'rom', 'غل': 'gal', 'غلا': 'gal', 'غلاطية': 'gal',
    'أف': 'eph', 'افسس': 'eph', 'في': 'php', 'فيلبي': 'php', 'عب': 'heb', 'عبرانيين': 'heb', 'يع': 'jas', 'يعقوب': 'jas',
    'رؤ': 'rev', 'رؤيا': 'rev', 'يه': 'jud', 'يهوذا': 'jud', 'طو': 'tob', 'طوبيا': 'tob', 'يهو': 'jdt', 'يهوديت': 'jdt',
    'حك': 'wisdom', 'حكمة': 'wisdom', 'سي': 'sir', 'سيراخ': 'sir', 'با': 'bar', 'باروخ': 'bar', 'أس': 'est', 'أستير': 'est',
    'عزرا': 'ezr', 'نحميا': 'neh'
};
const NUMBOOKS = { 'صم': ['sa1', 'sa2'], 'مل': ['ki1', 'ki2'], 'أخ': ['chr1', 'chr2'], 'مك': ['mac1', 'mac2'], 'كو': ['co1', 'co2'], 'تس': ['th1', 'th2'], 'تي': ['ti1', 'ti2'], 'بط': ['pe1', 'pe2'], 'يو': ['joh', 'jn1', 'jn2', 'jn3'] };
const ORD = { '١': 1, '٢': 2, '٣': 3, '1': 1, '2': 2, '3': 3 };
const REF_RE = /(?:([٠-٩0-9]{1,3})\s+)?([\u0621-\u064A]{2,9})\s*([٠-٩0-9]{1,3})\s*:\s*([٠-٩0-9]{1,3})(?:\s*[–—-]\s*([٠-٩0-9]{1,3}))?/g;
function resolveRef(ord, word) {
    const w = String(word).replace(/[إأآ]/g, 'ا');
    const k = word.replace(/[إأآ]/g, 'ا');
    if (ord && NUMBOOKS[k]) { const arr = NUMBOOKS[k]; return arr[(ORD[ord] || 1) - 1] || null; }
    return ABBR[k] || ABBR[word] || ABBR[w] || null;
}
const bookName = id => { const b = BOOKS.find(x => x.id === id); return b ? b.name : id; };
// ---------- references: superscripts in the sentence, a numbered list at the end ----------
// NOTES is the collector for the page being built. When it is null (index, search)
// references stay inline as before.
let NOTES = null;
// SRCMAP maps a printed footnote number to the note number it became on this page.
let SRC_TXT = {};
const REF_PAREN = /\(\s*([^()]{1,80}?)\s*\)/g;
function addSrcNote(text) {
    const key = 'src:' + text;
    let i = NOTES.findIndex(n => n.key === key);
    if (i < 0) { NOTES.push({ key: key, kind: 'src', text: text }); i = NOTES.length - 1; }
    return i + 1;
}
function srcSup(num) {
    return `<sup class="rn"><button class="sref" data-note="${num - 1}" aria-label="المرجع ${ar(num)}">${ar(num)}</button></sup>`;
}

function refBtn(bid, ch, v1, v2, label) {
    return `<button class="ref" data-ref="${bid}:${ch}:${v1}${v2 ? '-' + v2 : ''}">${isoNums(label)}</button>`;
}
function addNote(bid, ch, v1, v2, label) {
    const key = bid + ':' + ch + ':' + v1 + ':' + (v2 || v1);
    let i = NOTES.findIndex(n => n.key === key);
    if (i < 0) { NOTES.push({ key: key, bid: bid, ch: ch, v1: v1, v2: v2, label: label }); i = NOTES.length - 1; }
    return i + 1;
}
function sup(bid, ch, v1, v2, label) {
    return `<sup class="rn">${refBtn(bid, ch, v1, v2, ar(addNote(bid, ch, v1, v2, label)))}</sup>`;
}
/* كلمة عبرية/يونانية/قبطية بلون مختلف (طلب أبونا ١٧ ديسمبر ٢٠٢٦ · لون مقترح ومحسوب: #0B5F7A نهاري 7.16:1 · #9BDCF0 ليلي 11.33:1) */
function ancWrap(html) {
    const RE = /[\u0590-\u05FF\u0370-\u03FF\u2C80-\u2CFF][\u0590-\u05FF\u0370-\u03FF\u2C80-\u2CFF\u0300-\u036F\u05B0-\u05C7 \u05F3\u05F4\u2019]*/g;
    return String(html).split(/(<[^>]*>)/).map(seg => seg.charAt(0) === '<' ? seg : seg.replace(RE, m => '<span class="anc">' + m + '</span>')).join('');
}
function refsHTML(s) {
    let t = esc(s);
    if (NOTES) {
        // a citation lifted out of the prose at load time becomes a numbered note
        t = t.replace(/@@S(\d{1,4})@@/g, (m, num) => SRC_TXT[num] ? srcSup(addSrcNote(SRC_TXT[num])) : '');
    }
    // the Bible witness stays in the text: a verse reference is written in place, never numbered
    const out = t.replace(REF_RE, (m, ord, word, ch, v1, v2) => {
        const bid = resolveRef(ord, word);
        /* قرار أبونا ١٩ ديسمبر ٢:٢٧ م: كل الأرقام إنجليزي — الشواهد كمان. مفيش تحويل لعربي-هندي. */
        if (!bid) return '<span class="ref">' + m + '</span>';
        return refBtn(bid, unar(ch), unar(v1), v2 ? unar(v2) : '', m);
    });
    // أي رقم أو مرجع فاضل في النص بيتعزل LTR عشان ما يتقلبش
    return isoText(ancWrap(out));
}

function ltrRuns(t) {
    return esc(t).replace(/([A-Za-z][A-Za-z0-9 .,:'’()\-–&;]*[A-Za-z0-9.)])/g, '<span dir="ltr">$1</span>');
}
function notesHTML() {
    if (!NOTES || !NOTES.length) return '';
    const items = NOTES.map((n, i) => `<li><span class="nn">${ar(i + 1)}</span>${n.kind === 'src' ? `<button class="sn" data-note="${i}">${ltrRuns(n.text)}</button>` : refBtn(n.bid, n.ch, n.v1, n.v2, n.label)}</li>`).join('');
    return `<div class="notes"><h3 class="notes-h">المراجع</h3><ol class="notes-l">${items}</ol></div>`;
}

// ---------- bottom sheet: a verse on tap ----------
let shW = null;
function sheet() {
    if (shW) return shW;
    shW = document.createElement('div');
    shW.className = 'shw';
    shW.innerHTML = '<div class="shb"></div><div class="sh" role="dialog" aria-modal="true"><div class="shh"><span class="sht"></span><button class="shx" aria-label="إغلاق">✕</button></div><div class="shc"></div><div class="shf"></div></div>';
    document.body.appendChild(shW);
    shW.querySelector('.shb').onclick = closeSheet;
    shW.querySelector('.shx').onclick = closeSheet;
    return shW;
}
/* 2026-12-26 (عيب تنقّل): فتح شيت/لوحة جوه التطبيق كان بيغيّر المحتوى من غير history entry،
   فزرار الرجوع بتاع الموبايل كان بيخرج من الموقع (about:blank). كل فتحة بقت بتضيف entry،
   وpopstate بيقفل اللي مفتوح. الزرار الداخلي (رجوع/تم) زي ما هو — لو المستخدم قفله بنفسه
   بيفضل entry زيادة، وده معناه إن الرجوع بعد كده بيقفل حاجة مقفولة مش بيخرج من الموقع. */
const __views = [];
function viewOpen(close) {
    try { history.pushState({ ekhahView: 1 }, ''); } catch (e) { return; }
    if (typeof close === 'function') __views.push(close);
}
addEventListener('popstate', function () {
    const close = __views.pop();
    if (close) { try { close(); } catch (e) { } }
});

function closeSheet() { if (shW) shW.classList.remove('open'); }
async function openRef(bid, ch, range) {
    const el = sheet();
    const b = BOOKS.find(x => x.id === bid);
    const v1 = range.split('-')[0], v2 = range.split('-')[1] || v1;
    el.querySelector('.sht').textContent = (b ? b.name : bid) + ' ' + arsc(ch) + ': ' + arsc(v1) + (v2 !== v1 ? '–' + arsc(v2) : '');
    el.querySelector('.shc').innerHTML = '<p class="cap">جارٍ التحميل…</p>';
    el.querySelector('.shf').innerHTML = `<button class="btn on" id="shgo">اذهب إلى النص</button>`;
    el.classList.add('open');
    let c = null, failed = false;
    try { c = await getChapter(b, ch); } catch (e) { failed = true; }
    if (failed) { el.querySelector('.shc').innerHTML = '<p class="cap">هذا السفر غير محفوظ على الجهاز. افتح التطبيق مرة باتصال بالإنترنت.</p>'; return; }
    if (!c) { el.querySelector('.shc').innerHTML = '<p class="cap">لم يُعثر على الإصحاح.</p>'; return; }
    const vs = c.v.filter(v => +v.n >= +v1 && +v.n <= +v2);
    el.querySelector('.shc').innerHTML = vs.length ? vs.map(v => `<p class="v"><b>${arsc(v.n)}</b>${esc(v.t)}</p>`).join('') : '<p class="cap">لم يُعثر على الآية.</p>';
    el.querySelector('.shf').onclick = () => {
        closeSheet();
        pending = { tab: 'text', v: v1 };
        const h = '#/b/' + bid + '/' + ch;
        if (location.hash === h) viewChapter(BOOKS.find(x => x.id === bid), +ch);
        else location.hash = h;
    };
}
const arDigit = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
function openVerse(b, n, vn) {
    const el = sheet();
    const key = b.id + '.' + n;
    el.querySelector('.sht').textContent = b.name + ' ' + arsc(n) + ': ' + arsc(vn);
    el.querySelector('.shc').innerHTML = '<p class="cap">جارٍ التحميل…</p>';
    const shfEl = el.querySelector('.shf'); shfEl.innerHTML = ''; shfEl.onclick = null;
    if (!el.classList.contains('open')) viewOpen(closeSheet);
    el.classList.add('open');
    getChapter(b, n).then(c => {
        const v = c && (c.v || []).find(x => +x.n === +vn);
        if (!v) { el.querySelector('.shc').innerHTML = '<p class="cap">تعذّر تحميل هذه الآية.</p>'; return; }
        const sel = selVerses[key] || [];
        const ptIdx = (c.pts || []).findIndex(x => +x.a <= +vn && +vn <= +x.b);
        const tfIdx = (c.secs || []).findIndex(x => { const m = arDigit(x.r || '').match(/\d+/g) || []; if (!m.length) return false; const a = +m[0], z = +(m[1] || m[0]); return +vn >= a && +vn <= z; });
        el.querySelector('.shc').innerHTML = '<p class="v shv"><b>' + arsc(v.n) + '</b>' + esc(v.t) + '</p>' +
            '<div class="vacts"><button class="btn t-teal" data-act="copy">' + ACT_ICON.copy + '<span>نسخ الآية</span></button>' +
            '<button class="btn t-gold" data-act="hl">' + ACT_ICON.hl + '<span>' + (sel.includes(+vn) ? 'إزالة التظليل' : 'تظليل الآية') + '</span></button>' +
            '<button class="btn" data-act="sh">' + ACT_ICON.share + '<span>مشاركة الآية</span></button>' +
            (ptIdx >= 0 && !isNewMode(c) ? '<button class="btn" data-act="pt">' + ACT_ICON.pt + '<span>النقطة التي تشرحها</span></button>' : '') +
            (tfIdx >= 0 ? '<button class="btn" data-act="tf">' + ACT_ICON.tf + '<span>التفسير</span></button>' : '') + '</div>';
        const hlb = el.querySelector('[data-act="hl"]');
        if (hlb) hlb.onclick = () => {
            const arr = selVerses[key] || [];
            selVerses[key] = arr.includes(+vn) ? arr.filter(x => x !== +vn) : [...arr, +vn];
            const on = selVerses[key].includes(+vn);
            const dom = document.getElementById('v' + vn);
            if (dom) dom.classList.toggle('sel', on);
            hlb.querySelector('span').textContent = on ? 'إزالة التظليل' : 'تظليل الآية';
        };
        const cb = el.querySelector('[data-act="copy"]');
        if (cb) cb.onclick = async () => {
            const txt = '(' + b.name + ' ' + arsc(n) + ': ' + arsc(vn) + ') ' + v.t;
            try { await navigator.clipboard.writeText(txt); cb.querySelector('span').textContent = 'تم النسخ ✓'; }
            catch (e) { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); cb.querySelector('span').textContent = 'تم النسخ ✓'; } catch (_) { } t.remove(); }
        };
        const shb = el.querySelector('[data-act="sh"]');
        if (shb) shb.onclick = async () => {
            const txt = '(' + b.name + ' ' + arsc(n) + ': ' + arsc(vn) + ') ' + v.t;
            if (navigator.share) {
                try { await navigator.share({ text: txt }); shb.querySelector('span').textContent = 'تمت المشاركة ✓'; return; } catch (e) { if (e && e.name === 'AbortError') return; }
            }
            try { await navigator.clipboard.writeText(txt); shb.querySelector('span').textContent = 'تم النسخ ✓'; }
            catch (e) { const t2 = document.createElement('textarea'); t2.value = txt; document.body.appendChild(t2); t2.select(); try { document.execCommand('copy'); shb.querySelector('span').textContent = 'تم النسخ ✓'; } catch (_) { } t2.remove(); }
        };
        const pb = el.querySelector('[data-act="pt"]');
        if (pb) pb.onclick = () => { closeSheet(); curTab = 'pts'; ptIndex = ptIdx; savePos(key, { tab: 'pts', pt: ptIdx }); viewChapter(b, n, true); setScrollY(0); };
        const tb2 = el.querySelector('[data-act="tf"]');
        if (tb2) tb2.onclick = () => { closeSheet(); curTab = 'tafsir'; savePos(key, { tab: 'tafsir', open: tfIdx }); viewChapter(b, n, true); setScrollY(0); };
    }).catch(() => { el.querySelector('.shc').innerHTML = '<p class="cap">تعذّر تحميل هذه الآية.</p>'; });
}
function openSrc(i) {
    viewOpen(closeSheet);
    const n = NOTES && NOTES[i];
    if (!n) return;
    const el = sheet();
    el.querySelector('.sht').textContent = 'المرجع ' + ar(i + 1);
    el.querySelector('.shc').innerHTML = `<p class="srct">${ltrRuns(n.text)}</p><p class="cap">مصدر مكتوب.</p>`;
    el.querySelector('.shf').innerHTML = '<button class="btn" id="shclose">إغلاق</button>';
    el.querySelector('.shf').onclick = closeSheet;
    el.classList.add('open');
}
document.addEventListener('click', e => {
    const s = e.target.closest('[data-note]');
    if (s) { e.preventDefault(); openSrc(+s.dataset.note); return; }
    const t = e.target.closest('.ref[data-ref]');
    if (!t) return;
    e.preventDefault();
    const [bid, ch, range] = t.dataset.ref.split(':');
    openRef(bid, ch, range);
});

// ---------- storage ----------
const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
/* رسالة فشل الحفظ: بتظهر بس لما الكتابة في localStorage تفشل فعلاً (مساحة/تخزين مقفول).
   القاعدة: ممنوع نعلن نجاح قبل ما نتأكد إن الكتابة نجحت. */
let saveFailT = null;
function notifySaveFail() {
    let el = document.getElementById('saveFailToast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'saveFailToast';
        el.className = 'savefail';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
    }
    el.textContent = 'الحفظ مش ممكن دلوقتي — مساحة التخزين على الجهاز مليانة أو التخزين مقفول. جرّب تقفل تبويبات وكرّر.';
    el.hidden = false;
    clearTimeout(saveFailT);
    saveFailT = setTimeout(function () { el.hidden = true; }, 7000);
}
let read = store.get('ekhah-read.v2', {});
let fav = store.get('ekhah-fav.v1', {});
let ptread = store.get('ekhah-ptread.v2', {});
/* ٢٥ ديسمبر ٢٠٢٦ — zoom بقى «نسبة مئوية عن الحجم الافتراضي» (١٠٠ = الافتراضي).
   القديم كان ١٤٠ = الافتراضي، فبنهاجر مرة واحدة لمفتاح v2. */
let zoom = (function () {
    const v2 = store.get('ekhah-zoom.v2', null);
    if (v2 != null && isFinite(Number(v2))) return Number(v2);
    const old = Number(store.get('ekhah-zoom.v1', 140)) || 140;
    const n = Math.min(200, Math.max(50, Math.round(old / 1.4)));
    store.set('ekhah-zoom.v2', n);
    return n;
})();
let whlBoot = true;   /* ٢٤ ديسمبر ٢٠٢٦: ممنوع أي onChange بالغلط وقت التحميل */
let whlUser = false;  /* ما بنقبلش قيمة من البكرة إلا بعد لمسة/سكرول من المستخدم نفسه */
try {
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(t => document.addEventListener(t, e => {
        if (e.target && e.target.closest && e.target.closest('.whl')) whlUser = true;
    }, { passive: true, capture: true }));
} catch (e) { }   /* ١٤٠ = ١٠٠٪ بعد معايرة ٢٣ ديسمبر */
let lhVal = Number(store.get('ekhah-lh.v3', 1.4)) || 1.4;   /* ١٫٤ = ١٫٠ بعد المعايرة */   /* تباعد متصل ١٫٠ → ٢٫٠ (بكرة) */
let pos = store.get('ekhah-pos.v2', {});
let ptMode = store.get('ekhah-ptmode.v1', 'one');
/* الترجمة الإنجليزية (KJV): مخفية افتراضيًا، وحالتها بتتحفظ (قرار أبونا ١٨ ديسمبر ٢٠٢٦) */
let kjvOn = store.get('ekhah-kjv.v1', false) === true;
/* مستوى تفصيل النقاط (قرار أبونا ١٦ ديسمبر ٢٠٢٦): «مختصر» = p زي الأول (الافتراضي)،
   «مفصّل» = pts بكل السند الآبائي. الإضافة مش استبدال: الافتراضي متغيّرش. */
let ptSrc = store.get('ekhah-ptsrc.v1', 'p');
/* المفسّر في تاب التفسير (قرار أبونا ١٦ ديسمبر ٢٠٢٦): أكتر من مفسر، كل واحد في قسم باسمه.
   المفتاح interp في كل section، والافتراضي malaty عشان الملفات القديمة متتغيرش. */
let tfInterp = store.get('ekhah-tfinterp.v1', 'malaty');
const TF_MALATY = 'القمص تادرس يعقوب ملطي';
/* ممنوع نسبة افتراضية: لو مفيش interp ومفيش father، القسم يبقى «غير منسوب» مش «ملطي»
   (قرار أبونا ١٧ ديسمبر ٢٠٢٦ — نسبة كلام لمؤلف غلط أخطر من كارت بلا اسم). */
const tfKeyOf = sc => (String((sc && sc.interp) || '').trim() || 'unknown');
/* المصادر الآبائية بتعرض مدى الآيات تحت العنوان (طلب أبونا ١٧ ديسمبر ٢٠٢٦):
   ذهبي الفم بيدّي «١:١-٧». ملطي وفكري والموسوعة زي ما هم — عرضهم مايتغيرش. */
const TF_VERSES = { chrysostom: 1, cyril: 1, augustine: 1, gregorios: 1, boushi: 1, ibnqaysar: 1, mattheos: 1, makarios: 1 };
function tfInterpList(arr) {
  const map = new Map();
  (arr || []).forEach(c => (c.sections || []).forEach(sc => {
    const k = tfKeyOf(sc);
    if (!map.has(k)) map.set(k, { key: k, work: '', who: '' });
    const e = map.get(k);
    if (!e.work && String(sc.work || '').trim()) e.work = String(sc.work).trim();
    if (!e.who && String(sc.father || '').trim()) e.who = String(sc.father).trim();
  }));
  return [...map.values()];
}
const TF_NAMES = {"abraham": "الأب إبراهيم", "ambrose": "القديس أمبروسيوس", "ambrosiaster": "الأب أمبروسياستر", "ansemus": "الأب أنسيمُس الأورشليمي", "anthimus": "الأب أنثيموس أسقف أورشليم", "anthony": "القديس أنطونيوس الكبير", "aphrahat": "القديس أفراهاط", "athanasius": "البابا أثناسيوس الرسوليي", "augustine": "القديس أغسطينوس", "barnabas": "القديس برناباس", "barsanuphius": "الأب برصنوفيوس", "basil": "القديس باسيليوس الكبير", "caesarius": "الأب قيصريوس أسقف آرل", "cassian": "يوحنا كاسيان", "cassiodorus": "الأب كاسيدورس", "chairemon": "الأب شيريمون", "chrysostom": "القديس يوحنا ذهبي الفم", "clement_alex": "القديس إكليمنضس السكندري", "clement_rome": "القديس إكليمنضس الروماني", "cyprian": "القديس كبريانوس", "cyril": "القديس كيرلس الكبير", "cyril_jer": "القديس كيرلس أسقف أورشليم", "daoud": "الموسوعة الكنسية", "didymus": "القديس ديديموس الضرير", "dorotheus": "الأب دوروثيؤس من غزة", "elder": "الشيخ الروحاني", "ephrem": "القديس مار أفرام السرياني", "eusebius": "يوسابيوس القيصري", "evagrius": "القديس أوغريس من بنطس", "fakhry": "القمص أنطونيوس فكري", "fulgentius": "الأب فولجينتيوس", "gregory_great": "البابا غريغوريوس الكبير", "gregory_naz": "القديس غريغوريوس النزينزي", "gregory_nyssa": "القديس غريغوريوس أسقف نيصص", "gregory_thm": "القديس غريغوريوس الصانع العجائب", "hermas": "الأب هرماس", "hilary": "القديس هيلاري أسقف بواتييه", "hilary_arles": "هيلاري أسقف آرل", "hippolytus": "القديس هيبوليتس الروماني", "ignatius": "القديس أغناطيوس الأنطاكي", "irenaeus": "القديس إيريناؤس", "isaac_priest": "الأب إسحق", "isaac_syrian": "مار إسحق السرياني", "isaiah_scete": "القديس أشعياء الإسقيطي", "jerome": "القديس جيروم", "john_climacus": "القديس يوحنا الدرجي", "john_dalyatha": "الشيخ الروحاني (يوحنا الدلياتي)", "john_damascus": "الأب يوحنا الدمشقي", "john_saba": "القديس يوحنا سابا", "justin": "الشهيد يوستين", "macarius": "القديس مقاريوس الكبير", "makarios": "الأنبا مكاريوس الأسقف العام", "marius_victorinus": "الأب ماريوس فيكتورينوس", "martyrius": "الأب مرتيروس السرياني", "maximus_confessor": "الأب مكسيموس المعترف", "maximus_turin": "الأب مكسيموس أسقف تورينوو", "maximos_samuel": "القمص مكسيموس صموئيل", "nagib": "الأرشيذياكون نجيب جرجس", "pauline": "الأستاذة بولين تودري", "methodius": "القديس ميثوديوس", "moses": "الأب موسى", "moses_ethiopian": "القديس أنبا موسى الأسود", "nestorius": "الأب نسطوريوس", "origen": "العلامة أوريجانوس", "peter_chrysologus": "الأب بطرس خريستولوجوس", "philoxenus": "مار فيلوكسينوس المنبجي", "potinus": "القديس الأسقف بوتين", "serenus": "الأب سيرينوس", "severian": "سفيريان أسقف جبالة", "tertullian": "العلامة ترتليان", "theodore_mops": "الأب ثيؤدور أسقف المصيصة", "theodoret": "الأب ثيؤدورت أسقف قورش", "theonas": "الأب ثيوناس", "theophylact": "ثيؤفلاكت", "unknown": "غير منسوب", "valerian": "الأب فاليريان", "yaqub_sarugh": "القديس مار يعقوب السروجي"};

/* اختصار أسماء المفسّرين في التابات فقط (قرار أبونا ١٨ ديسمبر ٢٠٢٦).
   الاسم الكامل بيفضل في متن كل سكشن تحت «المصدر:» — ممنوع الاختصار في المتن. */
const TF_SHORT = {"malaty":"ملطي","abraham": "إبراهيم", "ambrose": "أمبروسيوس", "ambrosiaster": "أمبروسياستر", "ansemus": "أنسيمس", "anthimus": "أنثيموس", "anthony": "أنطونيوس", "aphrahat": "أفراهاط", "athanasius": "أثناسيوس", "augustine": "أغسطينوس", "barnabas": "برناباس", "barsanuphius": "برصنوفيوس", "basil": "باسيليوس", "caesarius": "قيصريوس", "cassian": "كاسيان", "cassiodorus": "كاسيدورس", "chairemon": "شيريمون", "chrysostom": "ذهبي الفم", "clement_alex": "إكليمنضس", "clement_rome": "إكليمنضس الروماني", "cyprian": "كبريانوس", "cyril": "كيرلس", "cyril_jer": "كيرلس أورشليم", "daoud": "الموسوعة", "didymus": "ديديموس", "dorotheus": "دوروثيوس", "elder": "الشيخ الروحاني", "ephrem": "أفرام", "eusebius": "يوسابيوس", "evagrius": "أوغريس", "fakhry": "فكري", "fulgentius": "فولجينتيوس", "gregory_great": "غريغوريوس الكبير", "gregory_naz": "النزينزي", "gregory_nyssa": "النيسي", "gregory_thm": "غريغوريوس العجائبي", "hermas": "هرماس", "hilary": "هيلاري", "hilary_arles": "هيلاري آرل", "hippolytus": "هيبوليتس", "ignatius": "أغناطيوس", "irenaeus": "إيريناؤس", "isaac_priest": "إسحق", "isaac_syrian": "إسحق", "isaiah_scete": "أشعياء", "jerome": "جيروم", "john_climacus": "الدرجي", "john_dalyatha": "الدلياتي", "john_damascus": "الدمشقي", "john_saba": "سابا", "justin": "يوستين", "macarius": "مقاريوس الكبير", "makarios": "مكاريوس", "marius_victorinus": "فيكتورينوس", "martyrius": "مرتيروس", "maximus_confessor": "مكسيموس المعترف", "maximus_turin": "تورينو", "maximos_samuel": "صموئيل", "nagib": "نجيب جرجس", "pauline": "تودري", "methodius": "ميثوديوس", "moses": "موسى", "moses_ethiopian": "موسى الأسود", "nestorius": "نسطوريوس", "origen": "أوريجانوس", "peter_chrysologus": "خريستولوجوس", "philoxenus": "فيلوكسينوس", "potinus": "بوتين", "serenus": "سيرينوس", "severian": "سفيريان", "tertullian": "ترتليان", "theodore_mops": "ثيؤدور", "theodoret": "ثيؤدورت", "theonas": "ثيوناس", "theophylact": "ثيؤفلاكت", "unknown": "غير منسوب", "valerian": "فاليريان", "yaqub_sarugh": "السروجي", "enc": "الموسوعة"};
/* الأسماء الكاملة زي ما هي في البيانات → الاسم المفرد (لمّ نفس الشخص بالرسم المختلف) */
const TF_FULL2SHORT = {"القمص أنطونيوس فكري": "فكري", "القس أنطونيوس فكري": "فكري", "القمص تادرس يعقوب ملطي": "ملطي", "الموسوعة الكنسية": "الموسوعة", "الموسوعة الكنسية لتفسير العهد القديم — كنيسة مار مرقس بمصر الجديدة": "الموسوعة", "القديس يوحنا ذهبي الفم": "ذهبي الفم", "القديس يوحنا الذهبي الفم": "ذهبي الفم", "القديس أغسطينوس": "أغسطينوس", "القمص متى المسكين": "متى المسكين", "الأنبا مكاريوس الأسقف العام": "مكاريوس", "القديس مقاريوس الكبير": "مقاريوس الكبير", "القديس أبا مقاريوس الكبير": "مقاريوس الكبير", "القديس أمبروسيوس": "أمبروسيوس", "الأب أمبروسياستر": "أمبروسياستر", "أمبروسياستر": "أمبروسياستر", "القديس جيروم": "جيروم", "القديس جيروم": "جيروم", "القديس جيروم": "جيروم", "العلامة أوريجانوس": "أوريجانوس", "العلامة أوريجانوس": "أوريجانوس", "القديس كيرلس الكبير": "كيرلس", "القديس كيرلس الإسكندري": "كيرلس", "القديس كيرلس أسقف أورشليم": "كيرلس أورشليم", "مار أفرام السرياني": "أفرام", "القديس مار أفرام السرياني": "أفرام", "القديس أفرام السرياني": "أفرام", "القديس باسيليوس الكبير": "باسيليوس", "القديس مار يعقوب السروجي": "السروجي", "مار يعقوب السروجي": "السروجي", "القديس يعقوب السروجي": "السروجي", "القمص مكسيموس صموئيل": "صموئيل", "الراهب القمص أنجيلوس المقاري": "أنجيلوس", "القديس إكليمنضس السكندري": "إكليمنضس", "القديس إكليمنضس الإسكندري": "إكليمنضس", "القديس إكليمنضس الروماني": "إكليمنضس الروماني", "الأنبا غريغوريوس": "غريغوريوس", "القديس غريغوريوس النزينزي": "النزينزي", "القديس غريغوريوس أسقف نيصص": "النيسي", "القديس غريغوريوس أسقف نيصص": "النيسي", "القديس غريغوريوس أسقف نيصص": "النيسي", "القديس غريغوريوس أسقف نيصص": "النيسي", "القديس غريغوريوس الصانع العجائب": "غريغوريوس العجائبي", "البابا غريغوريوس (الكبير)": "غريغوريوس الكبير", "الأب غريغوريوس (الكبير)": "غريغوريوس الكبير", "ابن كاتب قيصر": "كاتب قيصر", "أنبا بولس البوشي": "البوشي", "الراهب القمص يوأنس الأنبا بولا": "يوأنس", "الأستاذة بولين تودري": "تودري", "البابا أثناسيوس الرسوليي": "أثناسيوس", "القديس أثناسيوس الرسوليي": "أثناسيوس", "القديس البابا أثناسيوس الرسولي": "أثناسيوس", "القديس أثناسيوس الإسكندري": "أثناسيوس", "الأنبا أثناسيوس مطران بني سويف": "أثناسيوس بني سويف", "العلامة ترتليان": "ترتليان", "مار إسحق السرياني": "إسحق", "القديس مار إسحق السرياني": "إسحق", "القدِّيس مار اسحق السرياني": "إسحق", "القديس مار اسحق السرياني": "إسحق", "الأب إسحق": "إسحق", "القديس إيريناؤس": "إيريناؤس", "القديس كبريانوس": "كبريانوس", "الشهيد كبريانوس": "كبريانوس", "الأب قيصريوس أسقف آرل": "قيصريوس", "الأب قيصريوس": "قيصريوس", "الأب قيصريوس اسقف آرل": "قيصريوس", "الأب ثيؤدورت أسقف قورش": "ثيؤدورت", "الأب ثيؤدورت": "ثيؤدورت", "ثيؤدورت أسقف قورش": "ثيؤدورت", "ثيؤدرت أسقف قورش": "ثيؤدورت", "ثيؤدور أسقف المصيصة": "ثيؤدور", "الأب ثيؤدور أسقف المصيصة": "ثيؤدور", "الأرشيذياكون نجيب جرجس": "نجيب جرجس", "القديس أنطونيوس الكبير": "أنطونيوس", "القديس أنبا أنطونيوس الكبير": "أنطونيوس", "القديس أنبا أنطونيوس": "أنطونيوس", "الطوباوي أنبا أنطونيوس": "أنطونيوس", "يوحنا كاسيان": "كاسيان", "القديس يوحنا سابا": "سابا", "القديس هيبوليتس الروماني": "هيبوليتس", "القديس هيبوليتس": "هيبوليتس", "الأب هيبوليتس": "هيبوليتس", "القديس ديديموس الضرير": "ديديموس", "غير منسوب": "غير منسوب", "الأستاذ حلمي القمص يعقوب": "حلمي", "القديس أفراهاط": "أفراهاط", "القديس أفراهاط الحكيم الفارسي": "أفراهاط", "القديس هيلاري أسقف بواتييه": "هيلاري", "هيلاري أسقف آرل": "هيلاري", "الشيخ الروحاني (يوحنا الدلياتي)": "الدلياتي", "الشيخ الروحاني": "الدلياتي", "القديس يوحنا الدرجي": "الدرجي", "القديس يوحنا الدرجي (كليماكوس)": "الدرجي", "الأب يوحنا الدمشقي": "الدمشقي", "الأب موسى": "موسى", "القديس أنبا موسى الأسود": "موسى الأسود", "الأب أنسيمُس الأورشليمي": "أنسيمس", "الأب ثيوناس": "ثيوناس", "القديس أوغريس من بنطس": "أوغريس", "الأب أنثيموس أسقف أورشليم": "أنثيموس", "أنثيموس أسقف أورشليم": "أنثيموس", "الأب شيريمون": "شيريمون", "الأب فاليريان": "فاليريان", "الأب بطرس خريستولوجوس": "خريستولوجوس", "الأب برصنوفيوس": "برصنوفيوس", "القديس أغناطيوس الأنطاكي": "أغناطيوس", "الأب نسطوريوس": "نسطوريوس", "يوسابيوس القيصري": "يوسابيوس", "الشهيد يوستين": "يوستين", "القديس يوستينوس الشهيد": "يوستين", "القديس يوستين الشهيد": "يوستين", "الأب كاسيدورس": "كاسيدورس", "الأب مكسيموس المعترف": "مكسيموس المعترف", "الأب مكسيموس أسقف تورينوو": "تورينو", "الأب مكسيموس أسقف تورينو": "تورينو", "القديس دوروثيؤس": "دوروثيوس", "الأب دوروثيؤس": "دوروثيوس", "الأب دوروثيؤس من غزة": "دوروثيوس", "الأب دوروثيؤس": "دوروثيوس", "القديس الأسقف بوتين": "بوتين", "القديس ميثوديوس أسقف أولمبيوس": "ميثوديوس", "الأب ميثوديوس": "ميثوديوس", "القديس أشعياء الإسقيطي": "أشعياء", "مار فيلوكسينوس المنبجي": "فيلوكسينوس", "ثيؤفلاكت": "ثيؤفلاكت", "الأب فولجينتيوس": "فولجينتيوس", "الأب إبراهيم": "إبراهيم", "القديس برناباس": "برناباس", "الأب هرماس": "هرماس", "الأب ماريوس فيكتورينوس": "فيكتورينوس", "سفيريان أسقف جبالة": "سفيريان", "الأب مرتيروس السرياني": "مرتيروس", "الأب سيرينوس": "سيرينوس"};
function tfShortOf(it) {
    const k = String((it && it.key) || '');
    if (TF_SHORT[k]) return TF_SHORT[k];
    const nm = String((it && it.who) || '').trim();
    if (nm && TF_FULL2SHORT[nm]) return TF_FULL2SHORT[nm];
    if (k === 'unknown') return 'غير منسوب';
    return nm || k;
}
const tfLabel = it => {
  if (it.key === 'malaty') return 'تفسير ' + TF_MALATY;
  /* «غير منسوب» بس لما مفيش اسم أب أصلًا؛ لو فيه father بنعرضه هو */
  if (it.key === 'unknown' && String(it.who || '').trim()) {
    const nm0 = String(it.who).trim();
    return /^(تفسير|الموسوعة)/.test(nm0) ? nm0 : 'تفسير ' + nm0;
  }
  if (TF_NAMES[it.key]) return TF_NAMES[it.key];
  const nm = String(it.who || '').trim();
  /* الاسم الظاهر يفضل زي ما هو لو بيبدأ بـ«تفسير» أو «الموسوعة» (قرار أبونا ١٧ ديسمبر:
     مصدر مارمرقس اسمه «الموسوعة الكنسية» مش «تفسير الموسوعة الكنسية»). */
  if (nm) return /^(تفسير|الموسوعة)/.test(nm) ? nm : 'تفسير ' + nm;
  if (String(it.work || '').trim()) return String(it.work).trim();
  return it.key;
};
let last = store.get('ekhah-last.v1', null);
function lastTarget() {
    if (last && BOOKS.some(b => b.id === last.b)) { const b = BOOKS.find(x => x.id === last.b); const c = chByKey(b, last.n) || b.ch[0]; return { b, n: ck(c), c }; }
    const b0 = BOOKS[0]; return b0 ? { b: b0, n: ck(b0.ch[0]), c: b0.ch[0] } : null;
}
function readTotals() { const t = totalCh(); return { r: readCount(), t, pct: t ? Math.round(readCount() / t * 100) : 0 }; }
const posKey = (b, n) => b.id + '.' + n;
const getPos = k => pos[k] || {};

/* ٢٧ ديسمبر ٢٠٢٦: حفظ موضع القراءة لكل إصحاح — عشان «متابعة القراءة» ترجّع أبونا لمكانه.
   مهم: بنحفظ من #br-scroll بس. أي تمرير تاني (الفهرس، أي صفحة مش قارئ) مالوش دعوة؛
   من غير الشرط ده كان تمرير الفهرس بيتحفظ على مفتاح آخر إصحاح وبيضيّع المكان. */
if (!window.__posScroll) {
    window.__posScroll = 1;
    var __posT = null;
    addEventListener('scroll', function (ev) {
        var host = document.getElementById('br-scroll');
        if (!host) return;                              /* مش في شاشة القراءة */
        if (ev && ev.target && ev.target !== host) return;  /* تمرير النافذة أو أي حاجة تانية */
        if (!window.__posKey) return;
        if (typeof curTab !== 'undefined' && curTab !== 'text') return;
        clearTimeout(__posT);
        __posT = setTimeout(function () {
            var h = document.getElementById('br-scroll');
            if (!h) return;                             /* خرج من القارئ قبل ما الحفظ ينفّذ */
            var y = Math.round(h.scrollTop || 0);
            if (y > 40) savePos(window.__posKey, { y: y });
        }, 400);
    }, { passive: true, capture: true });
}

function savePos(k, patch) { pos[k] = Object.assign({}, pos[k] || {}, patch); store.set('ekhah-pos.v2', pos); }
function syncWheelPos() {
    /* ٢٤ ديسمبر ٢٠٢٦: البكرة تقف على القيمة الحالية — من غير init تاني ولا onChange */
    document.querySelectorAll('.whl').forEach(box => {
        const kind = box.getAttribute('data-whl');
        const inner = box.querySelector('.whl-in');
        if (!inner || !inner.children.length) return;
        const H = inner.children[0].offsetHeight;
        if (!H) return;
        const real = kind === 'fs' ? zoom : lhVal;
        /* ٢٥ ديسمبر ٢٠٢٦: البكرة بتعرض القيمة الحقيقية نفسها — مفيش قسمة على ١٫٤ */
        const shown = real;
        const min = kind === 'fs' ? 50 : 1.0, step = kind === 'fs' ? 1 : 0.05;
        const idx = Math.max(0, Math.min(inner.children.length - 1, Math.round((shown - min) / step)));
        box.setAttribute('aria-valuenow', String(real));
        if (Math.abs(box.scrollTop - idx * H) > 1) box.scrollTop = idx * H;
    });
}
const applyZoom = () => { zoom = Math.min(200, Math.max(50, Math.round(zoom))); document.documentElement.style.setProperty('--z', String(Math.round(zoom * 1.4) / 100)); store.set('ekhah-zoom.v2', zoom); const v = document.getElementById('zv'); if (v) v.textContent = zoom + '%'; syncWheelPos(); };
lhVal = Math.round(lhVal * 20) / 20;   /* ٢٥ ديسمبر ٢٠٢٦: التباعد على شبكة البكرة (٠٫٠٥) */
applyZoom();
applyLh();   /* ٢٣ ديسمبر ٢٠٢٦: التباعد المحفوظ يتطبق مع أول رسم */

// ---------- theme (auto / light / dark) ----------
let theme = store.get('ekhah-theme.v1', 'auto');
const prefersDark = () => window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches;
const THEME_ICON = { auto: '◐', light: '☀', dark: '☾' };
const THEME_LBL = { auto: 'تغيير الوضع', light: 'تغيير الوضع', dark: 'تغيير الوضع' };
function applyPrefs() {
    const dark = theme === 'dark' || (theme === 'auto' && prefersDark());
    const r = document.documentElement;
    r.dataset.theme = dark ? 'dark' : 'light';
    r.dataset.pref = theme;
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', dark ? '#111716' : '#0f766e');
    const b = document.getElementById('tb');
    if (b) { b.textContent = ''; b.dataset.pref = theme; b.title = THEME_LBL[theme] || ''; b.setAttribute('aria-label', THEME_LBL[theme] || 'تغيير الوضع'); }
    /* R2: سطح القراءة بيمشي على نفس وضع الصفحة (فاتح/داكن)
       ٣١ ديسمبر ٢٠٢٦: عنصر القارئ نفسه هو #brHost وعليه data-reader، فالسلكتور القديم
       (#brHost [data-reader] — عنصر جوه) ما كانش بيمسك حاجة، وزرار الوضع كان بيسيب القارئ فاتح. */
    const rh = document.querySelector('#brHost[data-reader], #brHost [data-reader]');
    if (rh) rh.setAttribute('data-theme', dark ? 'dark' : 'light');
}
/* ٣١ ديسمبر ٢٠٢٦: القارئ بيحفظ وضعه بنفسه (تلقائي/فاتح/داكن) وبيرسمه من حالته هو،
   فمجرد تغيير data-theme مش كفاية — لازم نغيّر حالته هو كمان من زراره، وإلا أول
   إعادة رسم (تغيير حجم الخط مثلًا) بترجّعه لـ«تلقائي». */
function syncReaderTheme() {
    try {
        const dark = theme === 'dark' || (theme === 'auto' && prefersDark());
        const want = dark ? 'dark' : 'light';
        const rh = document.querySelector('#brHost[data-reader], #brHost [data-reader]');
        if (!rh) return;
        if (rh.getAttribute('data-theme') === want) return;
        const chip = rh.querySelector('[data-theme="' + want + '"]');
        if (chip) chip.click();
    } catch (e) { }
}
applyPrefs();
if (window.matchMedia) { try { matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (theme === 'auto') applyPrefs(); }); } catch (e) { } }
function cycleTheme() {
    /* نفس منطق /apps/: الزرار بيقلب الحالة المعروضة نفسها (مش لفة auto → light → dark)،
       فكل دوسة بتغيّر الشكل المرئي من أي حالة تبدأ منها (١١ ديسمبر ٢٠٢٦) */
    const dark = theme === 'dark' || (theme === 'auto' && prefersDark());
    theme = dark ? 'light' : 'dark';
    applyPrefs();
    store.set('ekhah-theme.v1', theme);
    syncReaderTheme();
}

// ---------- data ----------
let BOOKS = [], BUILD = '';
const cacheMem = {};
const DATA_CACHE = 'ekhah-data';
/* الحزم هي مصدر محتوى الإصحاحات. نحافظ على ترتيب السفر للفهرس والبحث. */
async function bundleGet(kind, id) {
    return window.CH_BUNDLE ? window.CH_BUNDLE.get(kind, id) : null;
}
async function getBook(b) {
    if (!b) throw new Error('book');
    const chapters = await bundleGet('chapters', b.id);
    if (!chapters || !b.ch.every(c => chapters[ck(c)])) throw new Error('book unavailable');
    return b.ch.map(c => sanitizeCh(Object.assign({}, chapters[ck(c)])));
}
let fullP = null;
function loadFullBooks() {
    if (fullP) return fullP;
    fullP = (async () => {
        let j = null;
        for (let k = 0; k < 3 && !j; k++) {
            try { j = (window.loadBooks ? await window.loadBooks() : null); } catch (e) { }
            if (!j) await new Promise(z => setTimeout(z, 1000 * (k + 1)));
        }
        if (!j) { fullP = null; return; }
        j.books.forEach(f => { const b = BOOKS.find(x => x.id === f.id); if (b && b._stub) { b.ch = f.ch; b._stub = 0; } });
        const h = location.hash;
        if ((h === '' || h === '#' || h === '#/') && !document.querySelector('input:focus')) route();
    })();
    return fullP;
}
async function ensureCh(b) {
    if (!b || !b._stub) return;
    const m = await bundleGet('chmeta', b.id);
    if (m && Array.isArray(m.ch)) { b.ch = m.ch; b._stub = 0; return; }
    await loadFullBooks();
}
async function getChapter(b, n) {
    /* ملف الإصحاح لوحده لو موجود (الأسفار الكبيرة)، وإلا ملف السفر كامل. */
    let chapter = null;
    if (window.CH_BUNDLE && window.CH_BUNDLE.chapter) {
        try { chapter = await window.CH_BUNDLE.chapter(b.id, String(n)); } catch (e) { chapter = null; }
    }
    if (!chapter) {
        const chapters = await bundleGet('chapters', b.id);
        if (!chapters) throw new Error('book unavailable');
        chapter = chapters[String(n)];
    }
    return chapter ? sanitizeCh(Object.assign({}, chapter)) : null;
}
/* الترجمة الإنجليزية: حزمة «kjv» لكل مجموعة أسفار (زي باقي الحزم)، بتتحمّل مرة واحدة وتفضل في الكاش */
const KJV_MEM = {};
const KJV_P = {};   /* طلب kjv الجاري لكل سفر — مشاركة بدل تكرار، ومن غير كاش للفشل */
async function getKjv(b) {
    if (!b) return null;
    /* ٢٦ ديسمبر ٢٠٢٦: الفشل ما يتكاشش، والطلبات المتزامنة بتتشارك طلب واحد.
       قبل كده كان null بيتخزّن للأبد، فأول فشل (شبكة بطيئة) كان بيقفل زر «إظهار الترجمة» للجلسة كلها. */
    if (KJV_MEM[b.id]) return KJV_MEM[b.id];
    if (KJV_P[b.id]) return KJV_P[b.id];
    const p = (async function () {
        let j = null;
        try { j = await bundleGet('kjv', b.id); } catch (e) { j = null; }
        if (j && typeof j === 'object') { KJV_MEM[b.id] = j; return j; }
        return null;
    })();
    KJV_P[b.id] = p;
    p.then(function () { delete KJV_P[b.id]; }, function () { delete KJV_P[b.id]; });
    return p;
}

async function getSmall(url) {
    let res = null, dc = null;
    try { if (window.caches) { dc = await caches.open(DATA_CACHE); res = await dc.match(url); } } catch (e) { }
    if (!res) {
        res = await fetch(url);
        if (!res.ok) throw new Error('x');
        if (dc) dc.put(url, res.clone()).catch(() => { });
    }
    return res.json();
}
async function getApoloCh(b, n) {
    if (!b || !b.ap) return null;
    const k = b.id + '.ap';
    if (cacheMem[k]) return (cacheMem[k].chapters || []).find(x => x.n === n) || null;
    const bma = await bundleGet('apch', b.id);
    if (bma) { const c = bma['a' + n]; if (c && ((c.objections || []).length || (c.doctrines || []).length)) return c; }
    const apd = await getApolo(b);
    return apd ? (apd.chapters || []).find(x => x.n === n) || null : null;
}
async function getApoloBook(b) {
    if (!b || !b.ap) return null;
    const k = b.id + '.ap';
    if (cacheMem[k]) return cacheMem[k];
    const bmb = await bundleGet('apbook', b.id);
    if (bmb) return { book: bmb };
    return getApolo(b);
}
async function getMeta(b) {
    if (!b || !b.meta) return null;
    const m = await bundleGet('meta', b.id);
    if (!m) throw new Error('book introduction unavailable');
    const T = {};
    const proc = v => Array.isArray(v)
        ? v.map(s => Object.assign({}, s, { paragraphs: (Array.isArray(s && s.paragraphs) ? s.paragraphs : []).map(x => cleanSrc(extractCites(x, T))) }))
        : cleanSrc(extractCites(v, T));
    const mm = Object.assign({}, m, { intro: proc(m.intro), summary: proc(m.summary) });
    mm._src = T;
    return mm;
}
async function getApolo(b) {
    if (!b || !b.ap) return null;
    const k = b.id + '.ap';
    if (cacheMem[k]) return cacheMem[k];
    const ap = await bundleGet('apolo', b.id);
    if (ap && ap.chapters) { cacheMem[k] = ap; return ap; }
    return null;
}
const AP2_AR = '٠١٢٣٤٥٦٧٨٩';
const ap2Norm = s => String(s || '').replace(/[٠-٩]/g, d => AP2_AR.indexOf(d));
function ap2Refs(title, maxCh) {
    const t = ap2Norm(title);
    const out = [];
    const re = /[\u0621-\u064A]{2,}\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/g;
    let m;
    while ((m = re.exec(t))) {
        out.push([+m[1], m[2] ? +m[2] : +m[1]]);
        let i = re.lastIndex, k = 0;
        const chain = /^\s*(?:و|،|,)\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/;
        while (k++ < 6) {
            const mm = chain.exec(t.slice(i));
            if (!mm) break;
            out.push([+mm[1], mm[2] ? +mm[2] : +mm[1]]);
            i += mm[0].length;
        }
    }
    return out.filter(r => r[0] >= 1 && r[0] <= maxCh);
}
function ap2InCh(title, n, maxCh) {
    const refs = ap2Refs(title, maxCh);
    if (!refs.length) return true;
    return refs.some(r => n >= r[0] && n <= Math.max(r[0], r[1]));
}
async function getApolo2(b) {
    if (!b) return null;
    const k = '.ap2';
    if (!cacheMem[k]) {
        const data = await bundleGet('apolo2', '*');
        if (!data || !data.books) return null;
        cacheMem[k] = data;
    }
    const one = cacheMem[k] && cacheMem[k].books && cacheMem[k].books[b.id];
    return one ? { book: one } : null;
}
function srcBadge(t) {
    const x = String(t || '');
    if (!x) return '';
    if (x.indexOf('أرثوذكسي') >= 0) return 'أرثوذكسي';
    if (x.indexOf('كاثوليكي') >= 0) return 'كاثوليكي';
    if (x.indexOf('بروتستانتي') >= 0 || x.indexOf('إنجيلي') >= 0) return 'بروتستانتي';
    if (x.indexOf('يهودي') >= 0) return 'يهودي';
    if (x.indexOf('آبائي') >= 0) return 'آبائي';
    if (x.indexOf('أكاديمي') >= 0 || x.indexOf('محكّم') >= 0) return 'أكاديمي';
    return 'مرجع';
}
/* وسم مصدر المادة (طلب أبونا ١٧ ديسمبر ٢٠٢٦): من مقالات د. غالي · من تفسير القمص تادرس · من كتب الآباء */
const ORIGIN_LBL = { ghaly: 'من مقالات د. غالي', tadros: 'من تفسير القمص تادرس يعقوب ملطي', fikry: 'من تفسير القمص أنطونيوس فكري', fathers: 'من كتب الآباء', app: 'محتوى سابق' };
/* مواد موقوفة عن العرض بقرار أبونا (١٧ ديسمبر ٢٠٢٦) — في الملف بس مش بتتعرض لحد ما يقرر */
const AP_HIDDEN = [/^المسوح والمسيح$/, /^ان اليهودية انتشرت بالرعب$/, /^إن اليهودية انتشرت بالرعب$/];
const apVisible = list => (list || []).filter(b => !AP_HIDDEN.some(re => re.test(String((b && b.title) || '').trim())));
function apoloBoxesRaw(list, kind, openIdx, offset) {
    return list.map((b, i) => {
        let inner = '';
        /* فيه دفعات بتيجي بمفاتيح مختلفة (answer بدل reply · text بدل body · source نص) — بنقراها كلها من غير ما نغيّر المحتوى */
        const rep0 = Array.isArray(b.reply) ? b.reply : (b.reply ? [String(b.reply)] : (b.answer ? [String(b.answer)] : []));
        const SRC_TAIL = /^(تفسير|المصدر|الموسوعة|نقلًا عن|منقول من|عن)\b[\s\S]{0,140}(ملطي|القمص|أرثوذكسي|الأرثوذكسية|تادرس|st-takla)/;
        const rep = rep0.filter(x => !SRC_TAIL.test(String(x).trim()));
        let bodyUsed = false;
        if (kind === 'o') {
            /* نص الشبهة في الداتا بييجي في objection أو في body — بنعرض اللي فيه نص، ولو الاتنين فاضيين السطر ومسافته بيتشالوا (طلب أبونا ١٧ ديسمبر ٢٠٢٦) */
            const j2 = x => Array.isArray(x) ? x.join(' ') : String(x == null ? '' : x);
            const objTxt = j2(b.objection).trim() ? j2(b.objection) : j2(b.body).trim() ? j2(b.body) : '';
            if (objTxt.trim()) { inner += `<div class="apq"><span class="apq-l">الشبهة</span><p>${refsHTML(objTxt)}</p></div>`; bodyUsed = true; }
            inner += `<span class="apq-l">الرد</span>` + rep.map(p => `<p>${refsHTML(p)}</p>`).join('');
        }
        if (bodyUsed) { /* نص الشبهة اتعرض فوق، ما نكررهوش */ }
        else if (Array.isArray(b.body)) inner += b.body.map(p => `<p>${refsHTML(p)}</p>`).join('');
        else if (typeof b.body === 'string' && b.body.trim()) {
            /* عقيدة من عظات الآباء: النص الأصلي بالإنجليزي، وتحته الترجمة العربية معلَّمة إنها ترجمة (طلب أبونا ١٧ ديسمبر ٢٠٢٦) */
            inner += `<div class="apq"><span class="apq-l">النص الأصلي</span><p class="aporig" dir="ltr" lang="en">${esc(b.body.trim())}</p></div>`;
            if (b.text) inner += `<span class="apq-l">الترجمة العربية</span><p>${refsHTML(String(b.text))}</p>`;
        }
        else if (b.text) inner += `<p>${refsHTML(String(b.text))}</p>`;
        if (typeof b.source === 'string' && b.source.trim()) inner += `<div class="apfs"><p class="cap aplab">المصدر</p><p class="cap">${esc(b.source.trim())}</p></div>`;
        if (b.father || b.ref || b.ghaly) inner += `<p class="cap">${[b.father, b.ref, b.ghaly].filter(x => x && String(x).trim()).map(esc).join(' · ')}${b.url ? ` · <a href="${esc(b.url)}" target="_blank" rel="noopener">النص الكامل</a>` : ''}</p>`;
        if ((b.verses || []).length) inner += `<div class="apvs">${b.verses.map(v => `<p class="v"><b>${esc(v.ref)}</b>${esc(v.text)}</p>`).join('')}</div>`;
        if (b.quote) inner += `<blockquote class="fqq">«${refsHTML(b.quote)}»</blockquote>`;
        if ((b.srcs || []).length) inner += `<div class="apfs">${b.srcs.map(s => `<p class="cap"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}${s.type ? ` · ${esc(s.type)}` : ''}</a></p>`).join('')}</div>`;
        if ((b.src || []).length) inner += `<div class="apfs"><p class="cap aplab">المصدر</p>${b.src.map(s => `<p class="cap"><a href="${esc(s.url || '#')}" target="_blank" rel="noopener">${esc(s.title || 'المصدر')}</a>${s.date ? ` · ${esc(s.date)}` : ''}</p>`).join('')}</div>`;
        if ((b.more || []).length) inner += '<div class="apfs"><p class="cap aplab">مصادر أخرى</p>' + b.more.map(m => '<p class="cap"><a href="' + esc(m.url) + '" target="_blank" rel="noopener">' + esc(m.name) + (m.type ? ' · ' + esc(m.type) : '') + '</a></p>').join('') + '</div>';
        if ((b.fathers || []).length) inner += `<div class="apfs">${b.fathers.map(f => `<details class="apf"><summary>${esc(f.who)}${f.source ? ` · ${esc(f.source)}` : ''}</summary><blockquote class="fqq">«${refsHTML(f.quote)}»</blockquote>${f.url ? `<p class="cap"><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.source || 'المصدر')}</a></p>` : ''}</details>`).join('')}</div>`;
        const tags = (b.tags || []).map(t => `<span class="aptag">${esc(t)}</span>`).join('') + (b.origin && ORIGIN_LBL[b.origin] ? `<span class="aporg aporg-${esc(b.origin)}">${esc(ORIGIN_LBL[b.origin])}</span>` : '');
        const bodyTxt = Array.isArray(b.body) ? b.body.join(' ') : (typeof b.body === 'string' ? b.body : '');
        const srch = b.title + ' ' + (b.objection || bodyTxt) + ' ' + (b.tags || []).join(' ') + ' ' + (b.who || '') + ' ' + (b.quote || '') + ' ' + (b.note || '') + ' ' + (b.srcs || []).concat(b.more || []).map(s => s.name).join(' ') + ' ' + (b.src || []).map(s => (s.title || '') + ' ' + (s.date || '')).join(' ');
        return cardSection(offset + i, `<span class="cd-tl">${esc(b.title)}</span>${tags ? `<span class="aptags">${tags}</span>` : ''}`, inner, openIdx === offset + i, srch, kind === 'o' ? 't-gold' : 't-indigo');
    }).join('');
}
function apoloBoxes(list, kind, openIdx, offset) {
    list = apVisible(list);
    try { return apoloBoxesRaw(list, kind, openIdx, offset); }
    catch (e) {
        /* مادة واحدة بايظة ما تفقّعش التاب كله (١٧ ديسمبر ٢٠٢٦): بنعرضها نص بسيط بدل ما الصفحة تفضى */
        try { console.warn('apoloBoxes fallback:', e && e.message); } catch (_) { }
        return list.map((b, i) => {
            const t = String(b.title || 'مادة');
            const o = String(b.objection || b.text || '');
            const rp = Array.isArray(b.reply) ? b.reply.join(' ') : String(b.reply || b.answer || '');
            return cardSection(offset + i, esc(t), `<p>${esc(o)}</p><p>${esc(rp)}</p>`, false, t + ' ' + o + ' ' + rp, 't-grey');
        }).join('');
    }
}
function apoloBody(obj, doc, openIdx, intro) {
    let out = '';
    if (intro) out += `<div class="box">${refsHTML(intro)}</div>`;
    if (obj.length) out += `<h3 class="aph">شبهات وردود</h3><div class="secs">${apoloBoxes(obj, 'o', openIdx, 0)}</div>`;
    if (doc.length) out += `<h3 class="aph">عقائد</h3><div class="secs">${apoloBoxes(doc, 'd', openIdx, obj.length)}</div>`;
    return out || '<div class="box">لا يوجد محتوى هنا بعد.</div>';
}
// ---------- prose helpers ----------
const paras = t => String(t || '').split(/\n{2,}/).map(x => x.trim()).filter(Boolean);
const LEAD_RE = /^([^:：]{2,26}):\s*([\s\S]+)$/;
const okHead = h => !!h && h.length <= 60 && !/[.؟!]/.test(h) && (h.match(/\(/g) || []).length === (h.match(/\)/g) || []).length && !/[٠-٩0-9]\s*$/.test(h);
function sections(t) {
    return paras(t).map(p => {
        const lines = p.split('\n').map(x => x.trim()).filter(Boolean);
        if (lines.length > 1) {
            const h = lines[0].replace(/[:：]\s*$/, '').trim();
            if (okHead(h)) return { h, b: lines.slice(1) };
            return { h: '', b: lines };
        }
        const m = lines[0].match(LEAD_RE);
        if (m && okHead(m[1].trim())) return { h: m[1].trim(), b: [m[2]], lead: true };
        return { h: '', b: [lines[0]] };
    });
}
function srcLines(jb) {
    const L = [];
    if (jb.src_jewish && jb.src_jewish !== 'لا شيء') L.push(`<b>المصادر اليهودية:</b> ${esc(jb.src_jewish)}`);
    if (jb.src_other && jb.src_other !== 'لا شيء') L.push(`<b>مصادر أخرى:</b> ${esc(jb.src_other)}`);
    if (typeof jb.src === 'string' && jb.src.trim() && jb.src.trim() !== 'لا شيء') L.push(esc(jb.src.trim()));
    return L.length ? `<div class="srcs">${L.join('<br>')}</div>` : '';
}

// ---------- views ----------
const totalCh = () => BOOKS.reduce((s, b) => s + b.ch.length, 0);
const totalPts = () => BOOKS.reduce((s, b) => s + b.ch.reduce((x, c) => x + c.c, 0), 0);
const readCount = () => Object.values(read).reduce((s, a) => s + a.length, 0);
function zbar() { return `<div class="zb" role="group" aria-label="حجم الخط"><button class="btn" data-z="-5" aria-label="تصغير الخط">A−</button><button class="btn" data-zreset aria-label="إعادة الحجم الأصلي" id="zv">${zoom}%</button><button class="btn" data-z="5" aria-label="تكبير الخط">A+</button></div>`; }
function mountTop() {
    let bar = document.getElementById('tobar');
    if (!bar) {
        /* الزرار العائم كان بيقع فوق نص الكتاب (قياس ١١ ديسمبر: ٤٤×٤٤ فوق <main> على ٣٩٠).
           بقى جوه شريط سفلي بعرض الشاشة، والشريط نفسه بيختفي وهو مش محتاج. */
        bar = document.createElement('div');
        bar.id = 'tobar'; bar.className = 'tobar';
        const b = document.createElement('button');
        b.id = 'toTop'; b.type = 'button'; b.className = 'totop';
        b.setAttribute('aria-label', 'العودة إلى أعلى الصفحة');
        b.innerHTML = '<span class="tarr" aria-hidden="true">↑</span><span class="ttl">أعلى</span>';
        b.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
        bar.appendChild(b);
        document.body.appendChild(bar);
        const upd = () => bar.classList.toggle('on', window.scrollY > 480);
        addEventListener('scroll', upd, { passive: true });
        upd();
    }
}
let topSub = '';
function mountZfab() {
    /* الزرار العائم اتشال: ضبط الكتابة بقى زرار ثابت في الستارة جنب زرار الوضع،
       عشان ما يغطيش أي سطر من النص وهو ظاهر */
    const old = document.getElementById('zfab');
    if (old) old.remove();
}
/* «اسمع العظة» تطلع في الستارة تحت اسم الإصحاح وفوق الخط الذهبي (١١ ديسمبر ٢٠٢٦).
   الستارة مش بتتبني من جديد مع كل تنقّل، فالزر القديم بيتشال الأول — عشان مايتكررش. */
function placeYt() {
    const hdr = $app.querySelector('header.top'), wrap = hdr && hdr.querySelector('.wrap');
    if (!hdr || !wrap) return;
    [].slice.call(wrap.children).forEach(n => { if (n.classList && n.classList.contains('ytb')) n.remove(); });
    const yt = $app.querySelector('main > .ytb');
    if (!yt) { wrap.classList.remove('has-yt'); hdr.classList.remove('has-yt'); return; }
    wrap.appendChild(yt);
    wrap.classList.add('has-yt');
    hdr.classList.add('has-yt');
}
/* هيكل تحميل بدل الشاشة الفاضية: أول فتحة للإصحاح بتاخد ~٢ ثانية على الشبكة،
   وكانت بتعرض سطر صغير وباقي الصفحة فاضي (١١ ديسمبر ٢٠٢٦). */
function skeletonHTML() {
    const ws = [92, 78, 86, 64, 80, 54, 88, 70];
    return '<p class="cap" role="status">جارٍ التحميل…</p><div class="sk" aria-hidden="true"><div class="skbar"></div>' +
        ws.map(w => '<i class="skl" style="width:' + w + '%"></i>').join('') + '</div>';
}
/* 2026-12-26 (عيب مقاس): الستارة بتحسب ملاءمة العنوان بـscrollWidth على عنصر العنوان نفسه،
   وده بيفشل لما العنوان inline جوه غلاف مقصوص — النتيجة إن النص يتقص («إصحاح × رقيقة»).
   هنا بنقيس عرض النص الحقيقي بـRange ونختار: سطر واحد بأكبر خط يدخل، أو سطرين والمربع يكبر.
   ممنوع أي قص: لو ما دخلش في سطرين بأصغر خط، بنصغّر لحد ما يدخل. */
function measureTitleWidth(el, text, size) {
    try {
        var span = document.createElement('span');
        var cs = getComputedStyle(el);
        span.style.cssText = 'position:absolute;left:-9999px;top:0;white-space:nowrap;visibility:hidden;' +
            'font-family:' + cs.fontFamily + ';font-weight:' + cs.fontWeight + ';letter-spacing:' + cs.letterSpacing + ';' +
            'font-size:' + size + 'px';
        span.textContent = text;
        document.body.appendChild(span);
        var w = span.getBoundingClientRect().width;
        span.remove();
        return w;
    } catch (e) { return 0; }
}
function applyTitleFit(h1) {
    if (!h1 || !h1.__fit) return;
    var want = h1.__fit, cur = h1.style;
    for (var k in want) {
        if (cur.getPropertyValue(k) !== want[k] || cur.getPropertyPriority(k) !== 'important') {
            cur.setProperty(k, want[k], 'important');
        }
    }
    var wrap = h1.parentElement;
    if (wrap && wrap.tagName !== 'HEADER') {
        wrap.style.setProperty('height', 'auto', 'important');
        wrap.style.setProperty('max-height', 'none', 'important');
        wrap.style.setProperty('min-height', '0', 'important');
        wrap.style.setProperty('overflow', 'visible', 'important');
    }
}
function fitChapterTitle() {
    try {
        /* ٢ يناير ٢٠٢٧ (إزاحة مقيسة 0.0281 على اللايف): القياس قبل ما خط العنوان يوصل بياخد
           خط النظام، يحسب العنوان محتاج سطرين، ويطلع --cu-h = ٩٢px. بعد ما الخط يوصل بيرجع
           ٥٦px، فالشريط ينزل ٣٦px وmain يتحرك. مفيش قياس قبل ما الخطوط تخلص تحميل. */
        if (document.fonts && document.fonts.status !== 'loaded') {
            if (!window.__fitWait) {
                window.__fitWait = 1;
                try { document.fonts.ready.then(function () { window.__fitWait = 0; setTimeout(fitChapterTitle, 0); }); }
                catch (e0) { window.__fitWait = 0; }
            }
            return;
        }
        var hd = document.querySelector('header.top');
        if (!hd) return;
        var h1 = hd.querySelector('[data-cu-role="title"]') || hd.querySelector('.ttlwrap h1') || hd.querySelector('h1');
        if (!h1) return;
        /* ٢٥ ديسمبر ٢٠٢٦: نظام واحد يملك العنوان — الستارة (fitTitle).
           طول ما الستارة شغالة على نفس العنصر، chapter ميفرضش مقاس ولا سطر،
           وبيشيل أي ستايل كان فرضه هو قبل كده. */
        if (hd.hasAttribute('data-cu') && h1.hasAttribute('data-cu-role')) {
            if (h1.__fit) {
                var wasFit = h1.__fit;
                h1.__fit = null;
                for (var fk in wasFit) {
                    if (h1.style.getPropertyValue(fk) === wasFit[fk]) h1.style.removeProperty(fk);
                }
                try { dispatchEvent(new Event('resize')); } catch (e4) { }
            }
            return;
        }
        var cell = h1.closest('.cu-cell') || h1.parentElement;
        if (!cell) return;
        var wrap = h1.parentElement;
        var avail = Math.round(cell.getBoundingClientRect().width) - 1;
        if (avail < 24) return;
        var text = (h1.textContent || '').trim();
        if (!text) return;
        /* 2026-12-26: خط Aref Ruqaa تحت 14px بيفقد علامات الحروف (إ تبان «!» و د تبان «ر»)،
           فممنوع نصغّر تحت 14px. الترتيب: سطر واحد 16/15/14، وبعدها سطرين 16/15/14،
           والشريط بيكبر لو السطرين مش داخلين. */
        var CANDS = [[16, 0], [15, 0], [14, 0], [16, 1], [15, 1], [14, 1]];
        var best = null, fit = null;
        for (var i = 0; i < CANDS.length; i++) {
            var fs = CANDS[i][0], two = !!CANDS[i][1];
            var lh = two ? 1.3 : 1.45;
            var want = {
                'font-size': fs + 'px',
                'line-height': String(lh),
                'white-space': two ? 'normal' : 'nowrap',
                'overflow': 'visible',          /* ممنوع أي قص: العرض مضمون بالقياس */
                'text-overflow': 'clip',
                'display': 'block',
                'height': 'auto',
                'max-height': 'none',
                'margin': '0'
            };
            h1.__fit = want;
            applyTitleFit(h1);
            if (wrap && wrap !== hd) {
                wrap.style.setProperty('height', 'auto', 'important');
                wrap.style.setProperty('max-height', 'none', 'important');
                wrap.style.setProperty('min-height', '0', 'important');
                wrap.style.setProperty('overflow', 'visible', 'important');
            }
            var r = h1.getBoundingClientRect();
            var line = fs * lh;
            var ok = two
                ? (r.height <= line * 2 + 3 && r.width <= avail + 1)
                : (measureTitleWidth(h1, text, fs) <= avail);
            best = { fs: fs, two: two, lh: lh };
            if (ok) { fit = best; break; }
        }
        if (!fit) fit = best;                    /* أسوأ حالة: 14px سطرين */
        /* الشريط يكبر لو السطرين محتاجين مساحة أكبر (المربع بيكبر زي ما اتطلب) */
        try {
            var need = Math.ceil(fit.fs * fit.lh * (fit.two ? 2 : 1)) + 16;
            var rootEl = document.documentElement;
            if (need > 56) rootEl.style.setProperty('--cu-h', need + 'px');
            else rootEl.style.removeProperty('--cu-h');
        } catch (e2) { }
    } catch (e) { }
}

/* الستارة بتعيد التنسيق على resize/hashchange/fonts.ready — بنعيد الحساب بعدها.
   المراقب بيتأكد إن الستايل النهائي هو بتاعنا ومش بيعمل لوب (بيقارن القيم الأول). */
function wireTitleFit() {
    /* ٢٥ ديسمبر ٢٠٢٦: chapter هو التطبيق الوحيد اللي محتاج حد ١١px على ٣٢٠.
       الباقي بيفضل على الافتراضي ١٢px جوه الستارة. */
    try { document.documentElement.style.setProperty('--cu-title-min', '11px'); } catch (e5) { }
    var run = function () { fitChapterTitle(); };
    try {
        var hd = document.querySelector('header.top');
        if (hd && !hd.__titleFitMO) {
            hd.__titleFitMO = new MutationObserver(function () {
                var h1 = hd.querySelector('[data-cu-role="title"]') || hd.querySelector('h1');
                if (!h1) return;
                if (h1.__fit) applyTitleFit(h1);   /* الستارة كتبت ستايل جديد: نرجّع بتاعنا */
                else run();
            });
            hd.__titleFitMO.observe(hd, { subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
        }
    } catch (e) { }
    addEventListener('resize', run);
    addEventListener('orientationchange', run);
    setTimeout(run, 0); setTimeout(run, 400); setTimeout(run, 1500); setTimeout(run, 3000);
}

function shell(title, body, back, home) {
    document.body.classList.remove('p2');
    const ttlHref = back || (HOME === location.pathname ? '/' : HOME);   /* في الجذر: رجوع للمدخل */
    const sub = topSub; topSub = '';
    const hd = `<header class="top" data-appbar><div class="wrap">
  <span class="ib bk" aria-hidden="true" style="pointer-events:none"><img src="icons/icon-192.webp" alt="" width="34" height="34"></span>
  <button class="tbtn thm" id="tb" data-theme-toggle aria-label="تغيير الوضع"><svg class="thmico" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="i-sun"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></g><path class="i-moon" d="M20.6 14.8A8.8 8.8 0 0 1 9.2 3.4 8.9 8.9 0 1 0 20.6 14.8z"/></svg></button>
  <span class="barwhl v7nozoom"${home ? ' style="opacity:0;pointer-events:none"' : ''} role="group" aria-label="ضبط الكتابة">${(window.BAWWhl ? BAWWhl.html('fs', zoom) + BAWWhl.html('lh', lhVal) : '')}</span>
  <a id="backPill" class="bkhub" href="${ttlHref || '#/'}" aria-label="رجوع" data-back>رجوع</a>
  <div class="ttlwrap"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>
  </div></header>`;
    $app.classList.toggle('home', !!home);
    /* 2026-12-25 (CLS): البيت بيترسم مرتين (هيكل، وبعدين كامل لما books.json يوصل). إعادة بناء
       الشريط في الرسمة التانية كانت بترجّعه ٨٨px لحظة فتحرّك main ٣٢px تاني. لو الشريط اللي
       موجود هو نفسه المطلوب (نفس العنوان/الرجوع/العنوان الفرعي/البكرات)، بنستبدل <main> بس.
       الشكل النهائي زي ما هو بالظبط — نفس الـHTML، بس مش بيتبني من الأول. */
    const hdSig = title + '|' + (ttlHref || '') + '|' + (home ? 1 : 0) + '|' + (sub || '') + '|' + zoom + '|' + lhVal;
    const oldHd = $app.querySelector(':scope > header.top');
    if (oldHd && oldHd.getAttribute('data-hd-sig') === hdSig && $app.querySelector(':scope > main')) {
        $app.querySelector(':scope > main').outerHTML = `<main>${body}</main>`;
    } else {
        $app.innerHTML = `${hd}<main>${body}</main>`;
        const nh = $app.querySelector(':scope > header.top');
        if (nh) nh.setAttribute('data-hd-sig', hdSig);
    }
    /* 2026-12-25 (CLS): the curtain script styles the header ~1s later, so until then it kept its
       natural 88px and main sat 32px lower - the page then jumped. Pin the height the curtain will
       use, right now. Same final height, no extra work, no layout thrash. */
    try {
        const hdEl = $app.querySelector('header.top');
        if (hdEl) hdEl.style.setProperty('height', 'calc(var(--cu-h,56px) + env(safe-area-inset-top,0px))', 'important');
    } catch (e) { }
    placeYt();
    /* ٢٠٢٦-١٢-٢٠: الضغط على النسبة نفسها يرجّع ١٠٠٪ */
    $app.querySelectorAll('[data-zreset]').forEach(b => b.onclick = () => { zoom = 100; applyZoom(); });
    $app.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { const d = +b.dataset.z; zoom = d ? zoom + d : 100; applyZoom(); });
    const tb = $app.querySelector('[data-theme-toggle]');
    if (tb) tb.onclick = cycleTheme;
    /* البكرتين في الشريط نفسه (أبونا ٢٣ ديسمبر ٢٠٢٦) */
    if (window.BAWWhl) BAWWhl.init($app, (kind, v) => { if (whlBoot) return; if (!whlUser) return; if (kind === 'fs') { zoom = v; applyZoom(); } else { lhVal = v; applyLh(); } });
    if (window.BAWWhl) requestAnimationFrame(() => requestAnimationFrame(() => { whlBoot = false; syncWheelPos(); }));
    /* ٢٥ ديسمبر ٢٠٢٦: الشريط بيتعاد بناؤه بعد تغيير الثيم/الرسم، وبكرة جديدة ممكن
       تفضل على أول قيمة لو القيمة اتقرأت قبل ما تتحدّد. إعادة ضبط بعد الرسم
       (عملية آمنة ومتكرّرة) بتضمن إن البكرة تقف على القيمة الحالية. */
    if (window.BAWWhl) { setTimeout(syncWheelPos, 400); setTimeout(syncWheelPos, 1200); setTimeout(syncWheelPos, 2400); }
    $app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
    $app.querySelectorAll('[data-back]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      const t = a.getAttribute('href');
      if (!t) return;                                  /* مفيش هدف داخلي: الزرار معطّل */
      if (t.charAt(0) === '#') { location.hash = t.slice(1); return; }
      if (t === '/' || /^\/[a-z0-9-]+\//i.test(t)) { location.href = t; }   /* جذر التطبيق أو بيت أبويا */
    }));
    applyPrefs();
    mountTop();
    mountZfab();
    if (updateReady) showUpd();
    try { wireTitleFit(); } catch (e) { }
}

// ---------- reading-tools sheet (font size + line spacing) ----------
function applyLh() {
    /* ٢٣ ديسمبر ٢٠٢٦: التباعد بقى بكرة متصلة ١٫٠ → ٢٫٠ (خطوة ٠٫١) بدل سبع درجات */
    lhVal = Math.min(2.1, Math.max(1.0, Math.round(lhVal * 20) / 20));   /* ٢٥ ديسمبر ٢٠٢٦: شبكة البكرة ٠٫٠٥، والقيمة نفسها هي ارتفاع السطر الحقيقي */
    document.documentElement.style.setProperty('--lh', String(lhVal));
    /* v7.css بيعرّف --lh: var(--v7-lh)!important — فلازم نكتب المتغيّر الحقيقي كمان */
    document.documentElement.style.setProperty('--v7-lh', String(lhVal));
    store.set('ekhah-lh.v3', lhVal);
    const v = document.getElementById('lhval');
    if (v) v.textContent = lhVal.toFixed(1);
    syncWheelPos();
}
function syncZSheet() {
    const v = document.getElementById('zval');
    if (v) v.textContent = zoom + '%';
    const l = document.getElementById('lhval');
    if (l) l.textContent = ar(lhIdx + 1) + ' / ' + ar(LHS.length);
}
function closeZSheet() {
    const d = document.getElementById('zsh');
    if (d) d.classList.remove('open');
    document.documentElement.style.overflow = '';
}
/* شبكة تابات المفسّرين — نسختين للعرض على ٣٩٠ (قرار أبونا ١٨ ديسمبر ٢٠٢٦):
   (أ) ٦ في الصف، أقل خط ١١px، والاسم الطويل بيلفّ سطرين والتاب بيطول.
   (ب) ٤ في الصف على ٣٩٠ و٦ على ٧٦٨، وكل الأسماء ١٢.٥px سطر واحد.
   الاختيار من data-tf على <html> (الافتراضي أ). */
/* توزيع تابات المفسّرين (قرار أبونا ١٨ ديسمبر ٢٠٢٦ — نهائي): ٤ في الصف على الموبايل،
   و٦ على الشاشات الواسعة، وكل الأسماء بخط واحد ١٢.٥px بدون قص ولا لف. */
function tfGridCfg() {
    const wide = window.matchMedia('(min-width:700px)').matches;
    return { cols: wide ? 6 : 4, minFs: 12.5, minH: 44, wrap: false };
}
function fitTfWho() {
    const box = document.querySelector('.tfwho');
    if (!box) return;
    const cfg = tfGridCfg();
    box.style.setProperty('--tf-cols', cfg.cols);
    box.style.setProperty('--tf-minh', cfg.minH + 'px');
    box.classList.toggle('tfnowrap', !cfg.wrap);
    const all = [...box.querySelectorAll('.who')];
    const btns = all.filter(b => !b.hasAttribute('data-tfmore'));
    const more = all.find(b => b.hasAttribute('data-tfmore'));
    if (!btns.length) return;
    const rows = () => new Set(all.filter(b => !b.hidden).map(b => Math.round(b.getBoundingClientRect().top))).size;
    /* ٦ في الصف بالظبط وصفّين = ١٢ تاب ظاهر (قرار أبونا ١٨ ديسمبر ٢٠٢٦)،
       و«الباقي» صف لوحده تحتهم ومش بيتحسب من الستة. */
    btns.forEach(b => { b.hidden = false; });
    if (more) more.hidden = true;
    const perRow = cfg.cols, maxShow = perRow * 2;
    if (btns.length > maxShow) {
        btns.forEach((b, i) => { b.hidden = i >= maxShow; });
        if (more) { more.hidden = false; more.textContent = 'الباقي (' + ar(btns.length - maxShow) + ')'; }
    }
    /* اسم طويل ما يتقصّش: نقيس عرض النص نفسه ونصغّر خطّه لحد ما يسع في خانته
       (الأسماء المركّبة بتلفّ سطرين، والكلمة الواحدة الطويلة بس هي اللي بتصغّر) */
    const textW = el => {
        const r = document.createRange();
        r.selectNodeContents(el);
        const b = r.getBoundingClientRect();
        return b.width;
    };
    all.filter(b => !b.hidden).forEach(el => {
        el.style.removeProperty('font-size');
        const cs = getComputedStyle(el);
        const room = el.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0) - 1;
        let fs = parseFloat(cs.fontSize) || 12.5;
        let guard = 0;
        while (textW(el) > room && fs > cfg.minFs && guard++ < 20) {
            fs -= 0.5;
            el.style.setProperty('font-size', fs + 'px', 'important');
        }
    });
}
function openTfWhoSheet() {
    const box = document.querySelector('.tfwho');
    if (!box) return;
    const btns = [...box.querySelectorAll('.who')].filter(b => !b.hasAttribute('data-tfmore'));
    let d = document.getElementById('tfwsh');
    if (!d) {
        d = document.createElement('div');
        d.id = 'tfwsh';
        d.className = 'zsh';
        document.body.appendChild(d);
        d.addEventListener('click', e => { if (e.target === d || e.target.hasAttribute('data-tfclose')) closeTfWhoSheet(); });
    }
    d.innerHTML = '<div class="bd" data-tfclose></div><div class="pn" role="dialog" aria-modal="true" aria-label="كل المفسّرين">'
        + '<div class="gr"></div><p class="ttl">المفسّرون</p>'
        + '<div class="tfws">' + btns.map(b => `<button class="who${b.classList.contains('on') ? ' on' : ''}" data-tfpick="${esc(b.dataset.tfinterp)}">${esc(b.textContent)}${b.dataset.full ? `<span class="tfwn" dir="auto">${esc(b.dataset.full)}</span>` : ''}</button>`).join('') + '</div>'
        + '<button class="btn zdone" data-tfclose>تم</button></div>';
    d.querySelectorAll('[data-tfpick]').forEach(x => x.onclick = () => {
        const k = x.dataset.tfpick;
        closeTfWhoSheet();
        const src = box.querySelector(`[data-tfinterp="${k}"]`);
        if (src) src.click();
    });
    d.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
}
function closeTfWhoSheet() {
    const d = document.getElementById('tfwsh');
    if (d) d.classList.remove('open');
    document.documentElement.style.overflow = '';
}
function openZSheet() {
    viewOpen(closeZSheet);
    let d = document.getElementById('zsh');
    if (!d) {
        d = document.createElement('div');
        d.id = 'zsh';
        d.className = 'zsh';
        d.innerHTML = '<div class="bd" data-zclose></div><div class="pn" role="dialog" aria-modal="true" aria-label="ضبط الكتابة">'
            + '<div class="gr"></div>'
            + '<p class="ttl">حجم الخط</p>'
            + '<div class="zrow zwhl">' + BAWWhl.html('fs', zoom) + '</div>'
            + '<p class="ttl zttl2">تباعد الأسطر</p>'
            + '<div class="zrow zwhl">' + BAWWhl.html('lh', lhVal) + '</div>'
            + '<button class="btn zdone" data-zclose>تم</button>'
            + '</div>';
        document.body.appendChild(d);
        d.querySelectorAll('[data-zclose]').forEach(x => x.onclick = closeZSheet);
        /* البكرتين المشتركتين — نفس مكوّن كل التطبيقات */
        /* ٢٥ ديسمبر ٢٠٢٦ (بند «بكرة»): الشيت بيتعمل مرة واحدة ويفضل في الصفحة،
           فبكراته كانت بتفضل على القيم اللي كانت وقت الإنشاء. بنعيد بناء بكراته
           من القيم الحالية في كل فتح — المعروض = aria = الفعلي. */
        if (window.BAWWhl) {
            const rows = d.querySelectorAll('.zrow.zwhl');
            if (rows[0]) rows[0].innerHTML = BAWWhl.html('fs', zoom);
            if (rows[1]) rows[1].innerHTML = BAWWhl.html('lh', lhVal);
            BAWWhl.init(d, (kind, v) => { if (whlBoot) return; if (!whlUser) return; if (kind === 'fs') { zoom = v; applyZoom(); } else { lhVal = v; applyLh(); } });
        }
    }
    syncZSheet();
    d.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
}
addEventListener('keydown', e => { if (e.key === 'Escape') closeZSheet(); });
/* الزرار العائم ما يغطّيش خانة كتابة وهي شغالة */
document.addEventListener('focusin', e => { if (e.target && e.target.matches && e.target.matches('input,textarea')) document.body.classList.add('typing'); });
document.addEventListener('focusout', e => { if (e.target && e.target.matches && e.target.matches('input,textarea')) document.body.classList.remove('typing'); });

function route() {
    const h = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (!BOOKS.length) return;
    if (!(h[0] === 'b' && h[1] && h[2])) destroyChReader();
    if (h[0] === 'b' && h[1]) {
        if (LEGACY[h[1]]) {   // #/b/daa/13 و #/b/esa/10 → السفر الأصلي
            const L = LEGACY[h[1]];
            location.replace('#/b/' + L[0] + (h[2] ? '/' + (L[1][+h[2]] || h[2]) : ''));
            return;
        }
        const b = BOOKS.find(x => x.id === h[1]);
        if (b) return h[2] ? viewChapter(b, String(h[2])) : viewBook(b);
    }
    if (h[0] === 'aq') { if (typeof aqRoute === 'function') return aqRoute(h); }
    if (h[0] === 's') return viewSearch(decodeURIComponent(h[1] || ''));
    if (h[0] === 't' && h[1]) return viewTestament(String(h[1]).toUpperCase() === 'NT' ? 'NT' : 'OT');
    viewIndex();
}
addEventListener('hashchange', () => { try { loadFullCss(); } catch (e) { } if (BOOKS.length) route(); });
let idxQ = '';
let openT = null;
let heroV = null, heroKey = '';
async function fillHeroVerse() {
    const lt = lastTarget();
    if (!lt) return;
    const key = lt.b.id + '.' + lt.n;
    if (heroKey !== key) { heroKey = key; heroV = null; }
    if (!heroV) {
        try {
            const ch = await getChapter(lt.b, lt.n);
            const pick = hvPick((ch && ch.v) || []);
            if (pick) heroV = { t: cleanQ(pick.t.trim()), n: pick.n };
        } catch (e) { }
    }
    const el = document.getElementById('cdxverse');
    const vr = document.getElementById('cdxvref');
    if (!el || !vr) return;
    if (!heroV) { el.hidden = true; vr.hidden = true; return; }
    let t = heroV.t;
    if (t.length > 190) t = t.slice(0, 190).replace(/\s+\S*$/, '') + '…';
    el.textContent = t;
    vr.textContent = lt.b.name + ' ' + arsc(lt.n) + ': ' + arsc(heroV.n);
    try { window.__pp = 1; setTimeout(loadFullCss, 400); } catch (e) { }
    /* الغلاف الحيّ: اضغط الآية تفتحها بورقة الآية — قراءة ونسخ وتظليل ومشاركة */
    const wrap = el.closest('.cdxverse-wrap');
    if (wrap && heroV) {
        wrap.setAttribute('role', 'button');
        wrap.setAttribute('tabindex', '0');
        wrap.setAttribute('aria-label', 'افتح الآية: ' + vr.textContent);
        const open = () => openVerse(lt.b, lt.n, heroV.n);
        wrap.onclick = open;
        wrap.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } };
    }
}
function updateNow(btn) {
    const lab = btn.querySelector('span:last-child');
    const say = t => { if (lab) lab.textContent = t; };
    let done = false;
    const finish = () => { if (done) return; done = true; say('تم'); setTimeout(() => location.reload(), 700); };
    say('جاري التحديث');
    (async () => {
        try {
            if (!('serviceWorker' in navigator)) { say('تم'); setTimeout(() => location.reload(), 500); return; }
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
                reg.addEventListener('updatefound', () => {
                    const w = reg.installing;
                    if (w) w.addEventListener('statechange', () => { if (w.state === 'activated') finish(); });
                });
                await reg.update();
                if (reg.waiting) { try { reg.waiting.postMessage('skip'); } catch (e) { } }
            }
            setTimeout(finish, 2200);
        } catch (e) {
            say('تعذّر التحديث');
            setTimeout(() => say('حدث الآن'), 2500);
        }
    })();
}
function heroMotion() {
    const ring = document.querySelector('.cdxcta .ring circle:nth-child(2)');
    if (!ring) return;
    const target = ring.getAttribute('stroke-dashoffset');
    ring.setAttribute('stroke-dashoffset', ring.getAttribute('stroke-dasharray'));
    requestAnimationFrame(() => requestAnimationFrame(() => ring.setAttribute('stroke-dashoffset', target)));
}
/* التتمة بقت إصحاحات جوه السفر نفسه، فمفيش سفر اسمه «تتمة».
   ck() = مفتاح الإصحاح: رقمه عادةً، ولو الإصحاح نسخة تانية من رقم موجود
   (تتمة دانيال ٣، تتمة أستير ١٠) بياخد مفتاح مميّز زي «3b» عشان اللينك والتقدّم ما يتلخبطوش. */
const ck = c => String(c && c.k != null ? c.k : (c ? c.n : ''));
/* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا): اختصار اسم السفر لكارت «اقرأ اليوم» — «رؤ ١٤–١٨». */
const BK_ABBR = {gen:'تك',exo:'خر',lev:'لا',num:'عد',de:'تث',jo:'يش',jdg:'قض',rut:'را',sa1:'١صم',sa2:'٢صم',ki1:'١مل',ki2:'٢مل',chr1:'١أخ',chr2:'٢أخ',ezr:'عز',neh:'نح',tob:'طو',jdt:'يهو',est:'أس',job:'أي',psa:'مز',pro:'أم',ecc:'جا',sng:'نش',wisdom:'حك',sir:'سي',isa:'أش',jer:'إر',lam:'مرا',bar:'با',ezk:'حز',dan:'دا',hos:'هو',jol:'يؤ',amo:'عا',oba:'عو',jon:'يون',mic:'مي',nah:'نا',hab:'حب',zep:'صف',hag:'حج',zec:'زك',mal:'ملا',mac1:'١مك',mac2:'٢مك',mat:'مت',mar:'مر',luk:'لو',joh:'يو',act:'أع',rom:'رو',co1:'١كو',co2:'٢كو',gal:'غل',eph:'أف',php:'في',col:'كو',th1:'١تس',th2:'٢تس',ti1:'١تي',ti2:'٢تي',tit:'طي',phm:'فلي',heb:'عب',jas:'يع',pe1:'١بط',pe2:'٢بط',jn1:'١يو',jn2:'٢يو',jn3:'٣يو',jud:'يهذ',rev:'رؤ'};
const abbrOf = b => BK_ABBR[b && b.id] || (b && b.name ? b.name.split(' ').pop() : '');
const chByKey = (b, key) => ((b && b.ch) || []).find(c => ck(c) === String(key)) || null;

/* ===== خطة القراءة ٢٠٢٧ (١٩ ديسمبر ٢٠٢٦) =====
   «ابدأ/متابعة القراءة» بيفتح قراية النهاردة من خطة ٣٦٥ يوم (عهد قديم + عهد جديد + عدد الكلمات).
   التقدّم محفوظ في نفس مخزن القراءة (ekhah-read.v2)، فعدادات «تقدّمك في القراءة» بتتغذّى من الخطة. */
let PLAN = null, PLAN_P = null;
function loadPlan() {
  if (PLAN) return Promise.resolve(PLAN);
  if (!PLAN_P) PLAN_P = fetch('data/reading-plan.json').then(r => r.json()).then(j => (PLAN = j)).catch(() => null);
  return PLAN_P;
}
/* الخطة دورة ٣٦٥ قراءة لكل سنة: يوم الخطة = ترتيب اليوم في السنة (dayOfYear).
   ١ يناير = يوم ١ في أي سنة. في السنة الكبيسة ٢٩ فبراير بياخد قراية ٢٨ فبراير (يوم ٥٩)
   وكل اللي بعده ما بيتزحلقش، فالخطة تفضل ٣٦٥ يوم.
   الحساب على التاريخ بس (UTC) عشان فروق التوقيت الصيفي ما تزحلقش اليوم. */
const dayNum = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);
function planDayIndex(plan) {
  const n = plan.days.length;
  const now = new Date();
  const y = now.getFullYear();
  const doy = dayNum(y, now.getMonth() + 1, now.getDate()) - dayNum(y, 1, 1) + 1;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const eff = (leap && doy > 59) ? doy - 1 : doy;   /* ٢٩ فبراير = يوم ٥٩ زي ٢٨ فبراير */
  return Math.min(n, eff) - 1;
}
/* تقدّم الخطة محفوظ على الجهاز لكل يوم من أيام الدورة (١–٣٦٥) */
let planDone = store.get('ekhah-plan.v1', []);
const planDayDone = d => planDone.indexOf(d) >= 0;
const isoOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function chapterKeys(c) {
  const toAscii = t => String(t).replace(/[\u0660-\u0669]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  return toAscii(c).split(',').map(x => x.trim()).filter(Boolean).reduce((acc, part) => {
    const m = part.match(/^(\d+)\s*[-–]\s*(\d+)$/);
    if (m) { for (let i = +m[1]; i <= +m[2]; i++) acc.push(String(i)); }
    else if (/^\d+[a-z]$/.test(part)) acc.push(part);
    else { const k = part.replace(/\D+$/, ''); if (k) acc.push(k); }
    return acc;
  }, []);
}
function planChapters(day) {
  const out = [];
  [...((day && day.ot) || []), ...((day && day.nt) || [])].forEach(it => {
    const b = BOOKS.find(x => x.name === it.b) || BOOKS.find(x => norm(x.name) === norm(it.b));
    if (!b) return;
    chapterKeys(it.c).forEach(k => { const c = chByKey(b, k); if (c) out.push({ b, key: ck(c), n: c.n }); });
  });
  return out;
}
const isRead = k => (read[k.b.id] || []).some(x => String(x) === k.key);
function planToday(plan) {
  return plan.days[planDayIndex(plan)];
}
/* عدّادات «تقدّمك في القراءة» بتتحسب من أيام الخطة اللي اتعلّمت على الجهاز */
function planTotals(plan) {
  const ot = new Set(), nt = new Set();
  plan.days.forEach(day => {
    if (!planDayDone(day.d)) return;
    planChapters(day).forEach(c => (c.b.test === 'NT' ? nt : ot).add(c.b.id + '.' + c.key));
  });
  return { ot: ot.size, nt: nt.size, days: planDone.length };
}
function wirePlan() {
  const a = document.getElementById('ctaMain');
  if (!a) return;
  loadPlan().then(plan => {
    if (!plan || !plan.days || !document.getElementById('ctaMain')) return;
    const day = planToday(plan), chs = planChapters(day);
    if (!chs.length) return;
    /* ١٩ ديسمبر ٢٠٢٦ (قرار المالك): الزر بقى «قراءة اليوم» وبيفتح نصيب اليوم من الخطة بالترتيب،
       مش «حدث الآن» ولا آخر موضع قراءة. لو اليوم خلص بيرجع لأول إصحاح في اليوم. */
    const target = chs[0];
    a.setAttribute('href', '#/b/' + target.b.id + '/' + target.key);
    const k = a.querySelector('.k');
    /* ١٩ ديسمبر ٢٠٢٦ (نص أبونا النهائي): «اقرأ اليوم» عنوانًا، وتحته «ما يجب قراءته حسب الخطة السنوية».
       مفيش اسم سفر مكتوب تحت الزر — الزر بيفتح أول إصحاح في خطة اليوم بس. */
    if (k) k.textContent = 'اقرأ اليوم';
    /* ١٩ ديسمبر ٢٠٢٦ (نص أبونا النهائي — ٣ سطور): العنوان «اقرأ اليوم»، وتحته سطر العهد القديم
       وسطر العهد الجديد، كل واحد من نصيب اليوم في جدول الخطة. لو عهد مالوش نصيب النهاردة
       سطره يختفي. أكتر من إصحاح في عهد = مفصولين بفاصلة، ولو زادوا عن اتنين يتقصّروا بـ«…».
       الضغط بيفتح أول إصحاح في نصيب اليوم. */
    const lineOf = (test, label) => {
      const list = chs.filter(c => (test === 'NT' ? c.b.test === 'NT' : c.b.test !== 'NT'));
      if (!list.length) return '';
      /* ١٩ ديسمبر ٢٠٢٦: الرقم مربوط باسم السفر بـnon-breaking space — ما ينزلش لوحده على سطر */
      const parts = list.map(c => c.b.name + '\u00A0' + ar(c.n));
      /* ٢٦ ديسمبر ٢٠٢٦ (قرار أبونا): أول قراءة تبان كاملة ولو فيه غيرها «+عدد» —
         مفيش قصّ جوه اسم سفر أو رقم إصحاح. */
      /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا): بدل «+٤» بعد الرقم — مدى واضح «رؤيا يوحنا اللاهوتي ١٤–١٨».
         نفس السفر وأرقام متتالية = مدى؛ غير كده أول إصحاح + عدد. */
      const nums = list.map(c => +c.n).filter(n => isFinite(n));
      const sameBook = list.every(c => c.b.id === list[0].b.id);
      const consec = nums.length === list.length && nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
      if (list.length > 1 && sameBook && consec) {
        return label + ': ' + list[0].b.name + '\u00A0' + ar(nums[0]) + '–' + ar(nums[nums.length - 1]);
      }
      const extra = parts.length - 1;
      return label + ': ' + parts[0] + (extra > 0 ? ' +' + ar(extra) : '');
    };
    /* ١٩ ديسمبر ٢٠٢٦ (نص أبونا): «اقرأ اليوم» على اليمين، وتحته سطرين — الأعلى «عهد قديم» والأسفل «عهد جديد».
       السطرين دايماً موجودين؛ اللي مالهوش نصيب النهاردة يظهر بلافتته وبشرطة بس (مفيش نص مخترع). */
    const covEl = a.querySelector('#ctaCov'), ntEl = a.querySelector('#ctaNt');
    /* ١٩ ديسمبر ٢٠٢٦ (قرار أبونا): السطر يظهر بس لو فيه نصيب فعلي في اليوم — من غير شرطة ومن غير سطر فاضي. */
    const setLine = (el, txt) => {
      if (!el) return;
      if (txt) { el.textContent = txt; el.classList.remove('hide'); }
      else { el.textContent = ''; el.classList.add('hide'); }
    };
    /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا — ٣ سطور): «اقرأ اليوم» · اسم العهد · «رؤ ١٤–١٨». */
    const mainTest = chs.some(c => c.b.test !== 'NT') ? 'OT' : 'NT';
    const rangeOf = test => {
      const list = chs.filter(c => (test === 'NT' ? c.b.test === 'NT' : c.b.test !== 'NT'));
      if (!list.length) return '';
      const nums = list.map(c => +c.n).filter(n => isFinite(n));
      const consec = nums.length === list.length && nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
      const body = (consec && nums.length > 1) ? (ar(nums[0]) + '–' + ar(nums[nums.length - 1])) : nums.map(n => ar(n)).join('، ');
      return '<span class="rng">' + abbrOf(list[0].b) + '</span>\u00A0<span dir="ltr" class="rng-num">' + body + '</span>';
    };
    setLine(covEl, mainTest === 'OT' ? 'العهد القديم' : 'العهد الجديد');
    /* ٣٠ ديسمبر ٢٠٢٦: المدى جوه span dir=ltr عشان «رؤ ١٤–١٨» ما تتعرضش مقلوبة «١٨–١٤». */
    if (ntEl) { const h = rangeOf(mainTest); if (h) { ntEl.innerHTML = h; ntEl.classList.remove('hide'); } else { ntEl.textContent = ''; ntEl.classList.add('hide'); } }
    /* ٣٠ ديسمبر ٢٠٢٦ (اعتماد أبونا لخطة القراءة ٢ عهد قديم : ١ عهد جديد):
       كل سطر بيفتح أول إصحاح فيه هو — مش أول إصحاح في اليوم. الكارد نفسه
       لسه بيفتح أول إصحاح في اليوم زي ما كان. */
    const firstOf = test => chs.find(c => (test === 'NT' ? c.b.test === 'NT' : c.b.test !== 'NT'));
    [[covEl, mainTest], [ntEl, mainTest]].forEach(pair => {
      const el = pair[0], test = pair[1];
      if (!el) return;
      const first = firstOf(test);
      if (!first) { el.removeAttribute('data-href'); return; }
      el.setAttribute('data-href', '#/b/' + first.b.id + '/' + first.key);
      el.setAttribute('role', 'link');
      el.setAttribute('tabindex', '0');
      if (!el.dataset.wired) {
        el.dataset.wired = '1';
        el.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); const h = el.getAttribute('data-href'); if (h) location.hash = h; });
        el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); const h = el.getAttribute('data-href'); if (h) location.hash = h; } });
      }
    });
    /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا): «تقدّمك في القراءة» بيتحسب من الإصحاحات اللي اتقرأت فعلًا
       (ekhah-read.v2) — مش من أيام الخطة اللي اتعلّمت «خلصت». العدّاد القديم كان بيصفّر
       كل حاجة لأي حد بيقرا من غير ما يعلّم اليوم، وده اللي أبونا شافه ٠/١٠٧٧ و٠٪. */
    const cnt = test => BOOKS.filter(b => b.test === test).reduce((s2, b) => s2 + (read[b.id] || []).length, 0);
    const allOf = test => BOOKS.filter(b => b.test === test).reduce((s2, b) => s2 + b.ch.length, 0);
    const oR = cnt('OT'), nR = cnt('NT'), oA = Math.max(1, allOf('OT')), nA = Math.max(1, allOf('NT'));
    const o = document.getElementById('otCount'), nn = document.getElementById('ntCount');
    if (o) o.textContent = ar(oR);
    if (nn) nn.textContent = ar(nR);
    const seg = document.querySelectorAll('#pcard .seg i');
    if (seg.length === 2) {
      seg[0].style.width = Math.min(100, Math.round(oR / oA * 100)) + '%';
      seg[1].style.width = Math.min(100, Math.round(nR / nA * 100)) + '%';
    }
    const pctAll = Math.round((oR + nR) / Math.max(1, oA + nA) * 100);
    const ring = a.querySelector('.ring b');
    if (ring) ring.textContent = pctAll + '%';
    const dash = a.querySelector('.ring circle:nth-of-type(2)');
    if (dash) { const R2 = 2 * Math.PI * 19; dash.setAttribute('stroke-dashoffset', (R2 * (1 - pctAll / 100)).toFixed(1)); }
  });
}
/* ١٩ ديسمبر ٢٠٢٦: تابات «محتوى اليوم» — عقيدة/دفاعيات/تفسير.
   الاختيار بحسب ترتيب اليوم في السنة (نفس قاعدة خطة القراءة): يوم ١ = أول عنصر، وبيلفّ على العدد الكلي. */
function dayOfYearIndex(n) {
  const now = new Date(), y = now.getFullYear();
  const doy = Math.floor((Date.UTC(y, now.getMonth(), now.getDate()) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const eff = (leap && doy > 59) ? doy - 1 : doy;
  return n > 0 ? (eff - 1) % n : 0;
}
function wireDayTabs() {
  /* تفسير اليوم: إصحاح قراية النهاردة */
  loadPlan().then(plan => {
    if (!plan) return;
    const day = planToday(plan), chs = planChapters(day);
    const t = document.getElementById('dtTf');
    if (t && chs.length) t.setAttribute('href', '#/b/' + chs[0].b.id + '/' + chs[0].key);
  }).catch(() => { });
  /* عقيدة اليوم */
  fetch('bida3-data/index.json').then(r => r.json()).then(d => {
    const it = (d.items || []).filter(x => x && x.id);
    if (!it.length) return;
    const pick = it[dayOfYearIndex(it.length)];
    const a = document.getElementById('dtAq');
    if (a) a.setAttribute('href', '#/aq/' + encodeURIComponent(pick.id));
  }).catch(() => { });
  /* دفاعيات اليوم */
  /* ٢٠ ديسمبر ٢٠٢٦: فهرس محلي جوّا chapter بدل سحب ملف من تطبيق تاني (قرار أبونا) */
  fetch('data/df-index.json').then(r => r.json()).then(d => {
    const flat = [];
    Object.keys(d.items || {}).forEach(axis => {
      const ch = d.items[axis] || {};
      Object.keys(ch).forEach(id => flat.push({ axis, id }));
    });
    if (!flat.length) return;
    const pick = flat[dayOfYearIndex(flat.length)];
    const a = document.getElementById('dtDf');
    if (a) a.setAttribute('href', '/defa3iyat/#/i/' + encodeURIComponent(pick.axis) + '/' + encodeURIComponent(pick.id));
  }).catch(() => { });
}
function mountPlanStrip(b, n) {
  loadPlan().then(plan => {
    if (!plan || !plan.days) return;
    const main = document.querySelector('#app main');
    if (!main) return;
    const day = planToday(plan);
    /* R2: عدّ الإصحاحات من الخطة النشطة نفسها، وبلا تكرار لو الإصحاح مذكور مرتين */
    const seen = new Set();
    const chs = planChapters(day).filter(c => {
      const k = c.b.id + '.' + c.key;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
    if (!chs.some(c => c.b.id === b.id && c.key === String(n))) return;
    if (document.getElementById('planstrip')) return;
    const total = chs.length;
    const done0 = chs.filter(isRead).length;
    const chips = chs.map(c => `<a class="pchip${isRead(c) ? ' on' : ''}" href="#/b/${c.b.id}/${c.key}">${esc(c.b.name)} ${ar(c.n)}</a>`).join('');
    const el = document.createElement('div');
    el.className = 'planstrip'; el.id = 'planstrip';
    const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const now = new Date();
    const stamp = ar(now.getDate()) + ' ' + MN[now.getMonth()];
    /* الحالة غير فعل التعليم: سطر مستقل بيقرأ «قرأت ٠ من ٢»، والزرار اسمه «علّم كمقروء» */
    el.innerHTML = `<div class="ph"><b>خطة القراءة</b><span>يوم ${ar(day.d)} من ${ar(plan.days.length)} · ${stamp}</span></div>
      <div class="pchips">${chips}</div>
      <div class="pstatus" id="planday" role="status" aria-live="polite">${done0 === total && total > 0 ? 'اكتملت قراءة اليوم' : `قرأت <b>${ar(done0)}</b> من <b>${ar(total)}</b> اليوم`}</div>
      <button class="pbtn" id="plandone" type="button">علّم كمقروء</button>`;
    main.insertBefore(el, main.firstChild);
    const btn = document.getElementById('plandone');
    const stat = document.getElementById('planday');
    const paint = () => {
      const done = chs.filter(isRead).length;
      const complete = (done === total && total > 0 && planDayDone(day.d));
      if (stat) stat.innerHTML = complete
        ? 'اكتملت قراءة اليوم'
        : `قرأت <b>${ar(done)}</b> من <b>${ar(total)}</b> اليوم`;
      /* لما اليوم يكتمل، فعل التعليم بيتقفل — الحالة لوحدها هي اللي تفضل ظاهرة */
      if (btn) { btn.hidden = complete; btn.disabled = complete; btn.style.display = complete ? 'none' : ''; }
      el.querySelectorAll('.pchip').forEach((x, ix) => x.classList.toggle('on', isRead(chs[ix])));
    };
    if (btn) btn.onclick = () => {
      /* التعليم idempotent: لو الإصحاح متعلم ما بيتكررش — والكتابة لازم تنجح قبل أي إعلان نجاح */
      const trial = Object.assign({}, read);
      chs.forEach(c => { const a = trial[c.b.id] || []; if (!a.some(x => String(x) === c.key)) trial[c.b.id] = [...a, c.key]; });
      if (!store.set('ekhah-read.v2', trial)) { notifySaveFail(); return; }
      read = trial;
      const allRead = chs.every(isRead);
      if (allRead) {
        const nextPlan = planDayDone(day.d) ? planDone : [...planDone, day.d];
        if (!store.set('ekhah-plan.v1', nextPlan)) { notifySaveFail(); paint(); return; }
        planDone = nextPlan;
      }
      paint();
      if (allRead && planDayDone(day.d)) btn.textContent = 'علّم كمقروء';
    };
    paint();
  });
}
/* لينكات قديمة كانت بتروح لسفر التتمة المستقل: تتحوّل للسفر الأصلي */
const LEGACY = { daa: ['dan', { 3: '3b' }], esa: ['est', { 10: '10b' }] };
const canon = t => BOOKS.filter(b => !t || b.test === t);
function bookTile(b) {
    return `<a class="bcard" href="#/b/${b.id}"><span class="bn">${esc(b.name)}</span><span class="bc">${ar(b.ch.length)} إصحاحًا</span></a>`;
}
function bookCard(b) {
    const r = (read[b.id] || []).length;
    return `<a class="card" href="#/b/${b.id}"><span class="nm">${esc(b.name)}</span><span class="dt">${ar(b.ch.length)} إصحاحًا${r ? ' · قرأتَ ' + ar(r) : ''}</span></a>`;
}
function viewIndex() {
    NOTES = null;
    const k = norm(idxQ.trim());
    const searching = !!k;
    const list = b => !searching || norm(b.name).includes(k) || b.ch.some(c => norm(c.t).includes(k) || norm(c.g).includes(k));
    const lt = lastTarget(), rt = readTotals();
    const sumRead = t => BOOKS.filter(b => b.test === t).reduce((s, b) => s + (read[b.id] || []).length, 0);
    const otR = sumRead('OT'), ntR = sumRead('NT');
    const sumAll = t => BOOKS.filter(b => b.test === t).reduce((s, b) => s + b.ch.length, 0);
    const otT = sumAll('OT'), ntT = sumAll('NT');
    const pctOf = (r, t) => (t ? Math.round(r / t * 100) : 0);
    const tlistHTML = openT ? `<div class="tgrid">${canon(openT).map(bookTile).join('')}</div>` : '';
    const fl = [];
    BOOKS.forEach(b => (fav[b.id] || []).forEach(n => { const c = chByKey(b, n); if (c) fl.push({ b, c }); }));
    const shown = BOOKS.filter(list);
    const R = 2 * Math.PI * 19, off = R * (1 - Math.min(100, Math.max(0, rt.pct)) / 100);
    /* ١٩ ديسمبر ٢٠٢٦ (نص أبونا النهائي): سطرين ثابتين — العنوان «اقرأ اليوم» وتحته الوصف. */
    const startLabel = 'اقرأ اليوم';
    const chapLabel = '';   /* السطر التاني بيتحسب من خطة اليوم بعد التحميل — مفيش اسم قديم يتعرض */
    topSub = 'تفسير الكتاب المقدس';
    shell(APPX, `
  <div class="ctarow">
  <a class="cdxcta" id="ctaMain" href="${lt ? `#/b/${lt.b.id}/${lt.n}` : '#/'}">
    <span class="t"><span class="k">${startLabel}</span><span class="n l1" id="ctaCov"></span><span class="n n2 l2" id="ctaNt"></span></span>
    <span class="go" aria-hidden="true">‹</span>
  </a>
  <button class="pbar" id="pcard" aria-expanded="false" aria-controls="plist">
    <span class="rt">تقدّمك في القراءة</span>
    <span class="pcrow">
      <span class="pcol"><span class="rl">عهد قديم</span><b dir="ltr"><span id="otCount">${ar(otR)}</span> / ${ar(otT)}</b><span class="seg" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, pctOf(otR, otT)))}%"></i></span></span>
      <span class="pcol"><span class="rl">عهد جديد</span><b dir="ltr"><span id="ntCount">${ar(ntR)}</span> / ${ar(ntT)}</b><span class="seg" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, pctOf(ntR, ntT)))}%"></i></span></span>
    </span>
  </button>
  </div>
  <div class="cdxq row3">
    <button class="cq" data-act="fav"><span class="qi" aria-hidden="true">★</span><span>المفضلة</span></button>
    <button class="cdxfind" id="deep" type="button" aria-label="بحث شامل — ابحث داخل النصوص والنقاط في كل الأسفار" title="بحث شامل — ابحث داخل النصوص والنقاط في كل الأسفار"><span class="qi" aria-hidden="true">⌕</span><span class="lb">بحث شامل</span></button>
    <button class="cq" data-act="upd"><span class="qi"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5v4.2h-4.2"/></svg></span><span>حدث الآن</span></button>
  </div>
  ${fl.length ? `<h2 id="favsec">★ المفضلة <span class="cap">${ar(fl.length)}</span></h2><div class="grid">${fl.map(({ b, c }) => `<a class="card" href="#/b/${b.id}/${ck(c)}"><span class="nm">${esc(b.name)} · ${ar(c.n)}</span><span class="dt">${esc(c.t || (ar(c.c) + ' نقطة'))}</span></a>`).join('')}</div>` : ''}
  <div class="pcl" id="plist" hidden>${BOOKS.map(b => { const r = (read[b.id] || []).length; return `<a class="prow" href="#/b/${b.id}"><span class="prn">${esc(b.name)}</span><span class="prv">${ar(r)} / ${ar(b.ch.length)}</span></a>`; }).join('')}</div>
  <div class="daytabs row3" role="group" aria-label="محتوى اليوم">
    <a class="daytab" id="dtAq" href="#/aq"><span class="qi" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v18M7 8h10"/></svg></span><span class="lb">عقيدة اليوم</span></a>
    <a class="daytab" id="dtDf" href="/defa3iyat/"><span class="qi" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9.5 12l1.8 1.8 3.4-3.6"/></svg></span><span class="lb">دفاعيات اليوم</span></a>
    <a class="daytab" id="dtTf" href="#/"><span class="qi" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5"/><path d="M8 8h7M8 12h5"/></svg></span><span class="lb">تفسير اليوم</span></a>
  </div>
  <div class="deeptab" id="dtDeep" role="presentation"><span class="dtxt">دراسات متخصصة في الكتاب المقدس</span></div>
  ${searching ? `<h2 class="allsec">نتائج البحث <span class="cap">${ar(shown.length)}</span></h2>` : `<div class="tchoice" role="group" aria-label="العهدين">
    <button class="tbtn2 ot" type="button" data-t="OT" aria-expanded="${openT === 'OT' ? 'true' : 'false'}" aria-controls="tlist"><span class="tn">العهد القديم</span><span class="tc">${ar(canon('OT').length)} سفرًا</span></button>
    <button class="tbtn2 nt" type="button" data-t="NT" aria-expanded="${openT === 'NT' ? 'true' : 'false'}" aria-controls="tlist"><span class="tn">العهد الجديد</span><span class="tc">${ar(canon('NT').length)} سفرًا</span></button>
  </div>
  <div class="tlist" id="tlist"${openT ? '' : ' hidden'}>${tlistHTML}</div>`}
  ${searching ? `<div class="grid" id="bookgrid">${shown.map(bookCard).join('')}</div>` : ''}
  <section class="codex cdx-foot" aria-label="افتتاحية التطبيق">
    <div class="cdxphoto">
      <img class="cdxcover" src="icons/hero.webp" alt="" width="640" height="640" decoding="async">
      <span class="cdxshade" aria-hidden="true"></span>
      <div class="cdxverse-wrap">
        <p class="cdxverse" id="cdxverse"></p>
        <p class="cdxvref" id="cdxvref"></p>
      </div>
      <span class="cdxframe" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    </div>
    <div class="cdxbody">
      <h2 class="cdxname">إصحاح <span class="x">X</span> دقيقة</h2>
    </div>
  </section>
  <p class="cap">نص الآيات بترجمة فان دايك: ${ar(canon().length)} سفرًا و${ar(totalCh())} إصحاحًا.</p>
  <p class="cap">مع تفسير القمص تادرس يعقوب ملطي وأقوال الآباء وتفاسير متعددة لكل إصحاح.</p>
  <p class="cap" id="editionNote">نصوص الأسفار القانونية الثانية والمزمور ١٥١ مأخوذة من الترجمات الكاثوليكية العربية للكتاب المقدس (الترجمة اليسوعية)، عدا نص الآيات الأساسي فمن ترجمة فان دايك (ebible.org). سيراخ والحكمة: الترجمة اليسوعية القديمة (١٨٧٧م). يهوديت والمزمور ١٥١: الترجمة اليسوعية.</p>
  <p class="cap" id="editionNoteEn">الترجمة الإنجليزية: KJV (ملك عام). طوبيا: Douay-Rheims (Challoner). مزمور ١٥١: Brenton (السبعينية الإنجليزية).</p>
  <div class="actions"><button class="btn" id="aboutBtn" type="button">عن التطبيق</button></div>`, null, true);
    /* ١٩ ديسمبر ٢٠٢٦ (أبونا): السهمين أزرار فعلية تفتح كارطة العهد بتاعتها */
    document.querySelectorAll('#dtDeep .darb').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = document.querySelector('.tbtn2[data-t="' + b.getAttribute('data-t') + '"]');
        if (t) t.click();
      });
    });
    const dp = document.getElementById('deep');
    if (dp) dp.onclick = () => { location.hash = '#/s/'; };
    wirePlan();
    wireDayTabs();
    const tl = document.getElementById('tlist');
    $app.querySelectorAll('.tbtn2').forEach(b => b.onclick = () => {
      const t = b.dataset.t;
      openT = (openT === t) ? null : t;
      $app.querySelectorAll('.tbtn2').forEach(x => {
        const on = x.dataset.t === openT;
        x.setAttribute('aria-expanded', on ? 'true' : 'false');
        const g = x.querySelector('.tgo');
        if (g) g.textContent = on ? '⌃' : '‹';
      });
      if (tl) {
        tl.innerHTML = openT ? '<div class="tgrid">' + canon(openT).map(bookTile).join('') + '</div>' : '';
        tl.hidden = !openT;
      }
    });
    const pc = document.getElementById('pcard'), pl = document.getElementById('plist');
    if (pc && pl) pc.onclick = () => { const open = pc.getAttribute('aria-expanded') === 'true'; pc.setAttribute('aria-expanded', open ? 'false' : 'true'); pl.hidden = open; };
    $app.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
        const a = b.dataset.act;
        const go = (el, block) => { if (el) el.scrollIntoView({ behavior: 'smooth', block: block || 'center' }); };
        if (a === 'fav') { const f = document.getElementById('favsec'); if (f) go(f, 'start'); else { const g = document.getElementById('bookgrid') || document.querySelector('.tchoice'); if (g) go(g, 'start'); } }
        else if (a === 'search') { location.hash = '#/s/'; }
        else if (a === 'upd') { updateNow(b); }
        else if (a === 'dl') { const d = document.getElementById('dl'); if (d) { go(d); d.classList.add('hi'); setTimeout(() => d.classList.remove('hi'), 2200); } }
        else { const g = document.getElementById('bookgrid') || document.querySelector('.tchoice'); if (g) go(g, 'start'); }
    });
    fillHeroVerse();
    heroMotion();
    markUpd();
    checkUpd();
}

// ---------- testament section ----------
function viewTestament(t) {
    const isNT = t === 'NT';
    const name = isNT ? 'العهد الجديد' : 'العهد القديم';
    const books = BOOKS.filter(b => b.test === t);
    const cb = books;   // مفيش أسفار تتمة منفصلة بقت: كلها إصحاحات جوه أسفارها
    const rd = cb.reduce((s, b) => s + (read[b.id] || []).length, 0);
    const tt = cb.reduce((s, b) => s + chTotal(b), 0);
    const body = `<h2 class="tsec"><span class="cap">${ar(cb.length)} سفرًا · ${ar(rd)} من ${ar(tt)} إصحاحًا</span></h2><div class="grid">${cb.map(bookCard).join('')}</div>`;
    topSub = 'الكتاب المقدس';
    shell(name, body, '#/');
}

// ---------- book page: chapters / introduction / summary ----------
let bookTab = 'ch';
/* ٣٠ ديسمبر ٢٠٢٦ (طلب أبونا): مربعي «مقدمة السفر / الإصحاحات» بقوا ثابتين فوق الصفحة
   في الحالتين، والنشط منهم بياخد الكلاس .on (أغمق). */
function opPair(active) {
    return `<div class="op2"><button class="pcard op2b${active === 'ov' ? ' on' : ''}" id="opc" data-jump="0"><span class="op2t">مقدمة السفر</span></button><button class="pcard op2b${active === 'ch' ? ' on' : ''}" id="opch"><span class="op2t">الإصحاحات</span></button></div>`;
}
function cardSection(i, h, bodyHTML, open, s, tone) {
    return `<section class="cd ${tone || 't-teal'}${open ? ' open' : ''}" data-i="${i}" data-s="${esc(s || '')}"><button class="cd-h"><span class="cd-t">${h}</span><span class="cd-x" aria-hidden="true">▾</span></button><div class="cd-b">${bodyHTML}</div></section>`;
}
function metaSections(text) {
    const raw = Array.isArray(text)
        ? text.map(s => ({ h: String((s && s.heading) || '').trim(), b: (Array.isArray(s && s.paragraphs) ? s.paragraphs : []).map(x => String(x == null ? '' : x)).filter(x => x.trim()) })).filter(s => s.h || s.b.length)
        : sections(text);
    const prose = [];
    let placed = false;
    const out = [];
    for (const s of raw) {
        if (s.h) { out.push({ h: s.h, b: s.b.slice() }); continue; }
        prose.push.apply(prose, s.b);
        if (!placed) { out.push({ h: '', b: prose }); placed = true; }
    }
    return out;
}
/* «نظرة شاملة»: دمج المقدمة والملخص في نص واحد بدون جملة مكررة (قرار أبونا ١٧ ديسمبر ٢٠٢٦).
   مفيش حذف معلومة: أي فقرة مكررة حرفيًا بتتشال مرة واحدة بس. */
const OV_GROUPS = ['المقدمة', 'الموضوعات والدروس', 'ملخص السفر', 'الخلاصة', 'المصادر'];
const ovNorm = s => String(s).replace(/\s+/g, ' ').trim();
function ovSents(p) {
    /* تقسيم لجمل من غير ما يضيع أي حرف: كل علامة نهاية بتمشي مع المسافة اللي بعدها */
    const s = String(p), out = [];
    let start = 0;
    for (let i = 0; i < s.length; i++) {
        if ('.؟!…'.indexOf(s[i]) < 0) continue;
        let j = i + 1;
        while (j < s.length && '.؟!…'.indexOf(s[j]) >= 0) j++;
        /* علامة بعد كلمة قصيرة زي «١.» أو «م.» مش نهاية جملة — دي ترقيم قوايم واختصارات */
        if (j - start < 15) { i = j - 1; continue; }
        let k = j;
        while (k < s.length && /\s/.test(s[k])) k++;
        out.push(s.slice(start, k));
        start = k; i = k - 1;
    }
    if (start < s.length) out.push(s.slice(start));
    return out;
}
/* جملة كاملة بس هي اللي ينفع تتشال كتكرار: مقطوعة من نص مقتبس أو قصيرة زي «١.» مش جملة */
function ovFull(t) {
    const s = ovNorm(t);
    if (s.length < 12 || !/[.؟!]$/.test(s)) return false;
    if (/^[»)\]]/.test(s)) return false;
    const open = (s.match(/«/g) || []).length, close = (s.match(/»/g) || []).length;
    const po = (s.match(/\(/g) || []).length, pc = (s.match(/\)/g) || []).length;
    return open === close && po === pc;
}
function ovGroupOf(h, fromSummary) {
    const t = String(h || '').replace(/\s+/g, ' ').trim().replace(/[«»"']/g, '');
    if (!t) return fromSummary ? 2 : 0;
    if (/مصادر|المراجع/.test(t)) return 4;
    if (/موضوعات|الدروس|دروس/.test(t)) return 1;
    if (/(ال)?خلاصة|الدرس النهائي|ما جمعته|ما يبقى|مايبقى|الختام/.test(t)) return 3;
    if (/^(أولًا|أولا|ثانيًا|ثانيا|ثالثًا|ثالثا|رابعًا|رابعا|خامسًا|سادسًا|سابعًا|ثامنًا|تاسعًا|عاشرًا)/.test(t)) return 2;
    if (/ملخص|تقسيم|أقسام|البنية|بناء السفر/.test(t)) return 2;
    return 0;
}
/* جملة الملخص الافتتاحية اللي بتقول اسم السفر العبري/العربي بتتشال، بس لو المقدمة فيها الاسم فعلًا
   (قرار أبونا ١٧ ديسمبر ٢٠٢٦: مفيش تكرار). لو المقدمة مفيهاش الاسم، الجملة بتفضل — مش بنرمي معلومة. */
function ovDropNameSentence(meta, secs) {
    const NAME = /(اسمه\s+العبري|اسمه\s+العربي|بالعبرية|السبعينية)/;
    if (!NAME.test(JSON.stringify((meta && meta.intro) || ''))) return secs;
    for (const s of secs) {
        for (let i = 0; i < s.b.length; i++) {
            const toks = ovSents(s.b[i]);
            const j = toks.findIndex(t => NAME.test(t));
            if (j < 0) continue;
            s.b[i] = s.b[i].replace(toks[j], '').trim();
            if (!s.b[i]) s.b.splice(i, 1);
            return secs;
        }
    }
    return secs;
}
function metaOverviewGroups(meta) {
    const A = metaSections(meta && meta.intro);
    const B = ovDropNameSentence(meta, metaSections(meta && meta.summary).map(s => ({ h: s.h, b: s.b.slice() })));
    const buckets = [[], [], [], [], []];
    A.forEach(s => buckets[ovGroupOf(s.h, false)].push({ h: s.h || '', b: s.b.slice() }));
    B.forEach(s => buckets[ovGroupOf(s.h, true)].push({ h: s.h || '', b: s.b.slice() }));
    const out = [];
    buckets.forEach((list, g) => {
        if (!list.length) return;
        const merged = [], at = new Map();
        for (const s of list) {
            const k = ovNorm(s.h);
            if (k && at.has(k)) { const t = merged[at.get(k)]; t.b = t.b.concat(s.b); continue; }
            if (k) at.set(k, merged.length);
            merged.push({ h: s.h, b: s.b.slice() });
        }
        const seen = new Set(), secs = [];
        for (const s of merged) {
            const b = [];
            for (const p of s.b) {
                let keep = '';
                for (const t of ovSents(p)) {
                    const k = ovNorm(t);
                    if (!k) { keep += t; continue; }
                    if (!ovFull(t)) { keep += t; continue; }
                    if (seen.has(k)) continue;
                    seen.add(k); keep += t;
                }
                if (keep.trim()) b.push(keep.trim());
            }
            if (b.length) secs.push({ h: s.h, b });
        }
        if (secs.length) out.push({ g, name: OV_GROUPS[g], secs });
    });
    return out;
}
function metaOverviewBody(b, meta, key) {
    NOTES = [];
    SRC_TXT = meta._src || {};
    const groups = metaOverviewGroups(meta);
    const st = getPos(key);
    const openIdx = (st.open == null) ? 0 : st.open;
    /* ٢٨ ديسمبر ٢٠٢٦ (قرار أبونا ١٠:١٢ م، بعد تصحيحه): «ملخص السفر» بس هو اللي بيتجمّع
       في كارت واحد (أولًا/ثانيًا/ثالثًا/رابعًا كنص متصل). باقي الأقسام — المقدمة
       (اسم السفر · الكاتب · سنة الكتابة · الغرض منه) والموضوعات والدروس والخلاصة
       والمصادر — بتفضل زي اللايف بالحرف: كل عنصر كارت لوحده. */
    const FLAT_GROUP = 'ملخص السفر';
    /* ٢٨ ديسمبر ٢٠٢٦ ٣:٤٧ ص (طلب أبونا): «ملخص السفر» يتضمّ جوه «الموضوعات والدروس»،
       و«المصادر» جوه «الخلاصة» — ٣ كروت في صف واحد في كل مجموعة. النصوص والأسماء
       والترتيب زي ما هي بالحرف، والشرائح (toc) فضلت زي ما هي وبتشاور على مكانها الجديد. */
    const MERGE_INTO = { 'ملخص السفر': 'الموضوعات والدروس', 'المصادر': 'الخلاصة' };
    const flatInner = x => x.secs.map(s => (s.h ? `<h4 class="ovsh">${esc(s.h)}</h4>` : '') + s.b.map(y => `<p>${refsHTML(y)}</p>`).join('')).join('');
    const flatSearch = x => x.name + ' ' + x.secs.map(s => (s.h || '') + ' ' + s.b.join(' ')).join(' ');
    const groups0 = groups;
    const groupsMerged = [];
    groups0.forEach(g => {
        const host = MERGE_INTO[g.name] ? groups0.find(x => x.name === MERGE_INTO[g.name]) : null;
        if (host && host !== g) { (host._m = host._m || []).push(g); return; }
        groupsMerged.push(g);
    });
    const plan = groupsMerged.map(g => {
        const cards = [];
        const add = (src, title, html, search) => cards.push({ src, title, html, search });
        if (String(g.name).trim() === FLAT_GROUP) add(g.name, g.name, flatInner(g), flatSearch(g));
        else g.secs.forEach(s => add(g.name, s.h || g.name, s.b.map(x => `<p>${refsHTML(x)}</p>`).join(''), (s.h || '') + ' ' + s.b.join(' ')));
        (g._m || []).forEach(m => {
            if (String(m.name).trim() === FLAT_GROUP) add(m.name, m.name, flatInner(m), flatSearch(m));
            else m.secs.forEach(s => add(m.name, s.h || m.name, s.b.map(x => `<p>${refsHTML(x)}</p>`).join(''), (s.h || '') + ' ' + s.b.join(' ')));
        });
        return { g, cards };
    });
    let ci = 0;
    const firstOf = {};
    plan.forEach(p => p.cards.forEach(c => { if (!(c.src in firstOf)) firstOf[c.src] = ci; ci++; }));
    const chips = groups0.map(g => `<button class="chip" data-jump="${firstOf[g.name] == null ? 0 : firstOf[g.name]}">${esc(g.name)}</button>`);
    ci = 0;
    /* ٣٠ ديسمبر ٢٠٢٦ (طلب أبونا): اتشالت عناوين المجموعات (اسم + عدّاد) والشرائح اللي
       بأسماء المجموعات وخانة البحث. كل كروت التابات بقت شبكة واحدة متصلة، ٣ في الصف،
       والكارت المفتوح بياخد الصف كله عشان النص يفضل مقروء. المحتوى والترتيب زي ما هما. */
    const body = plan.map(p => p.cards.map(c => { const i = ci++; return cardSection(i, esc(c.title), c.html, i === openIdx, c.search); }).join('')).join('');
    const toc = '';
    /* ٢٨ ديسمبر ٢٠٢٦ (قرار أبونا ١٠:٣٦ م): مكان كارت المقدمة بقى مربعين جانب بعض:
       «مقدمة السفر» (يفتح محتوى المقدمة — الافتراضي) و«الإصحاحات» (يستكمل الدراسة).
       والاتنين اتشالوا من جوّه «مزيد» فمفيش تكرار. */
    return `<div class="opening">${opPair('ov')}
    <div class="secs ovflat">${body}</div>${notesHTML()}</div>`;
}
function metaBody(b, meta, key, which) {
    NOTES = [];
    const text = which === 'intro' ? meta.intro : meta.summary;
    SRC_TXT = meta._src || {};
    const plain = which === 'intro' ? 'المقدمة' : 'الملخص';
    const secs = metaSections(text).map(s => ({ h: s.h || plain, b: s.b, own: !!s.h }));
    const st = getPos(key);
    const openIdx = (st.open == null) ? 0 : st.open;
    const toc = secs.map((s, i) => s.own ? `<button class="chip" data-jump="${i}">${esc(s.h)}</button>` : '').join('');
    const body = secs.map((s, i) => cardSection(i, esc(s.h), s.b.map(x => `<p>${refsHTML(x)}</p>`).join(''), i === openIdx, s.h + ' ' + s.b.join(' '))).join('');
    return `<div class="opening"><button class="pcard opc" id="opc"><span class="pct"><span class="pck">${which === 'intro' ? 'مقدمة السفر' : 'ملخص السفر'}</span><span class="pcn">${esc((which === 'intro' ? 'مقدمة ' : 'ملخص ') + b.name)}</span></span><span class="pcgo">انتقل إلى أول قسم ›</span></button>
    <div class="toc">${toc}</div>
    <input class="find" data-find="meta" placeholder="ابحث في ${which === 'intro' ? 'المقدمة' : 'الملخص'}" aria-label="بحث">
    <div class="secs">${body}</div>${notesHTML()}</div>`;
}
/* ٢٨ ديسمبر ٢٠٢٦: هيكل صفحة السفر قبل وصول بياناتها — تاب «مقدمة السفر» هو الظاهر،
   ومفيش أي لينك إصحاح في الرسمة الأولى عشان الضغطة ما تنزلش على إصحاح بالغلط. */
function bookIntroWait() {
    const tabs = BOOK_TABS.map(([v, l]) => `<button class="btn tabt${v === 'overview' ? ' on' : ''}" data-btab="${v}" role="tab" aria-selected="${v === 'overview' ? 'true' : 'false'}">${BTAB_ICON[v] || ''}<span>${l}</span></button>`).join('');
    return `<div class="tabs booktabs" role="tablist">${tabs}</div>` + skeletonHTML();
}
function bookChapterList(b, rd) {
    return `<button class="pcard chp" id="chpick" aria-expanded="false" aria-controls="chplist"><span class="pct"><span class="pck">الإصحاحات</span><span class="pcn">${ar(chTotal(b))} إصحاحًا · قرأتَ ${ar(rd.length)}</span></span><span class="pcgo">اختر إصحاحًا ›</span></button><div class="chpl" id="chplist" hidden>${b.ch.map(c => { const k = ck(c), on = rd.some(x => String(x) === k); return `<a class="chchip${on ? ' r' : ''}" href="#/b/${b.id}/${k}">${ar(c.n)}${c.k ? '<i class="tagadd">تتمة يونانية</i>' : (c.add ? '<i class="tagadd">تتمة</i>' : '')}${on ? ' ✓' : ''}</a>`; }).join('')}</div><div class="grid">${b.ch.map(c => { const k = ck(c), on = rd.some(x => String(x) === k); return `<a class="card" href="#/b/${b.id}/${k}"><span class="num">${ar(c.n)}${on ? ' ✓' : ''}</span><span class="nm">${c.k ? '<i class="tagadd">تتمة يونانية</i>' : (c.add ? '<i class="tagadd">تتمة</i>' : '')}${esc(c.t)}</span><span class="dt">${ar(c.c)} نقطة · ${esc(c.g)}</span></a>`; }).join('')}</div>`;
}
let bookRender = 0;
async function viewBook(b, keep) {
    const hash = location.hash, render = ++bookRender;
    const current = () => hash === location.hash && render === bookRender;
    const rd = read[b.id] || [];
    const subtitle = b.test === 'NT' ? 'العهد الجديد' : 'العهد القديم';
    NOTES = null;
    if (!keep) {
        bookTab = 'overview';
        /* ٢٨ ديسمبر ٢٠٢٦ (عطل «الضغط على سفر يفتح نص إصحاح»): أول رسم لصفحة السفر كان
           قايمة الإصحاحات، والمقدمة بتيجي بعدها بشبكة. الصفحة كانت بتتبدّل تحت صباع
           المستخدم، فأي ضغطة تانية (أو ضغطة متأخرة) تنزل على كارت إصحاح وتفتح نص
           الإصحاح مباشرة. دلوقتي أول رسم هو تاب «مقدمة السفر» فاضي (هيكل تحميل) — مفيش
           ولا لينك إصحاح على الشاشة قبل ما المقدمة توصل. */
        topSub = subtitle;
        shell(esc(b.name), bookIntroWait(), '#/');
        $app.querySelectorAll('[data-btab]').forEach(t => t.onclick = () => {
            bookTab = t.dataset.btab; viewBook(b, true); setScrollY(0);
        });
        setScrollY(0);
    }
    const [meta, apd] = await Promise.all([
        b.meta ? getMeta(b).catch(() => null) : null,
        b.ap ? getApoloBook(b).catch(() => null) : null,
        ensureCh(b).catch(() => {}),
    ]);
    if (!current()) return;
    const hasApBO = !!((apd && (apd.book.objections || []).length) || ap2Has(b));
    let ap2 = null;
    if (bookTab === 'apolo' && ap2Has(b)) { try { ap2 = await getApolo2(b); } catch (e) { } }
    if (!current()) return;
    const apObjs = (ap2 && ap2.book.objections && ap2.book.objections.length) ? ap2.book.objections.slice() : ((apd && apd.book.objections) || []);
    const hasApBD = !!(apd && (apd.book.doctrines || []).length);
    if ((!meta && bookTab !== 'ch' && bookTab !== 'apolo' && bookTab !== 'apold') || (bookTab === 'apolo' && !hasApBO) || (bookTab === 'apold' && !hasApBD)) bookTab = 'ch';
    const bTabs = BOOK_TABS.concat(hasApBO ? [['apolo', 'دفاعيات']] : [], hasApBD ? [['apold', 'عقيدة']] : []);
    let body = '';
    if (meta || hasApBO || hasApBD) body += `<div class="tabs booktabs" role="tablist">${bTabs.map(([v, l]) => `<button class="btn tabt${bookTab === v ? ' on' : ''}" data-btab="${v}" role="tab">${BTAB_ICON[v] || ''}<span>${l}</span></button>`).join('')}</div>`;
    if (bookTab === 'overview' && meta) body += metaOverviewBody(b, meta, b.id + '.overview');
    else if (bookTab === 'intro' && meta) body += metaBody(b, meta, b.id + '.intro', 'intro');
    else if (bookTab === 'summary' && meta) body += metaBody(b, meta, b.id + '.summary', 'summary');
    else if (bookTab === 'apolo' && hasApBO) body += apoloBody(apObjs, [], -1, (ap2 && ap2.book.intro) || (apd && apd.book.intro));
    else if (bookTab === 'apold' && hasApBD) body += apoloBody([], apd.book.doctrines || [], -1);
    else body += (meta ? opPair('ch') : '') + bookChapterList(b, rd);
    topSub = subtitle;
    shell(esc(b.name), body, '#/');
    $app.querySelectorAll('[data-btab]').forEach(t => t.onclick = () => { bookTab = t.dataset.btab; viewBook(b, true); setScrollY(0); });
    const cp = document.getElementById('chpick'), cl = document.getElementById('chplist');
    if (cp) cp.onclick = () => { const open = cp.getAttribute('aria-expanded') === 'true'; cp.setAttribute('aria-expanded', open ? 'false' : 'true'); cl.hidden = open; };
    bindInteractions(b, bookTab === 'overview' || bookTab === 'intro' || bookTab === 'summary' ? b.id + '.' + bookTab : null);
    setScrollY(0);
}

// ---------- shared interactions: collapse, filter, jump ----------
function bindInteractions(b, key) {
    const main = $app.querySelector('main');
    main.querySelectorAll('.cd').forEach(cd => {
        const h = cd.querySelector('.cd-h');
        h.onclick = () => { cd.classList.toggle('open'); if (key) savePos(key, { open: cd.classList.contains('open') ? +cd.dataset.i : -1 }); };
    });
    main.querySelectorAll('[data-jump]').forEach(ch => ch.onclick = () => {
        const i = +ch.dataset.jump, cd = main.querySelector(`.cd[data-i="${i}"]`);
        if (!cd) return;
        cd.classList.add('open');
        if (key) savePos(key, { open: i });
        cd.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    const cp = document.getElementById('chpick'), cl = document.getElementById('chplist');
    if (cp && cl) cp.onclick = () => { const open = cp.getAttribute('aria-expanded') === 'true'; cp.setAttribute('aria-expanded', open ? 'false' : 'true'); cl.hidden = open; };
    const opc = document.getElementById('opc');
    if (opc) opc.onclick = () => {
        const cd = main.querySelector('.cd');
        if (!cd) { const t = main.querySelector('[data-btab="overview"]'); if (t) t.click(); return; }
        cd.classList.add('open');
        cd.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    /* مربع «الإصحاحات» جنبه: بيستكمل الدراسة (نفس تاب الإصحاحات).
       ٣٠ ديسمبر ٢٠٢٦: الحالة النشطة بتتنقل بالكلاس .on — الافتراضي «مقدمة السفر». */
    const opch = document.getElementById('opch');
    if (opch) opch.onclick = () => {
        const t = main.querySelector('[data-btab="ch"]'); if (!t) return;
        opch.classList.add('on');
        if (opc) opc.classList.remove('on');
        t.click();
    };
    const f = main.querySelector('.find');
    if (f) {
        /* سطر نتيجة البحث الحي (١١ ديسمبر ٢٠٢٦): البحث بيفلتر القايمة وهي بتتكتب،
           فمن غير السطر ده الصفحة بتفضى من غير أي تفسير لما مفيش نتيجة. */
        const st = document.createElement('p');
        st.className = 'fstatus'; st.hidden = true; st.setAttribute('role', 'status');
        f.insertAdjacentElement('afterend', st);
        const showStatus = (q0, hits, total) => {
            st.textContent = '';
            if (!q0) { st.hidden = true; return; }
            st.hidden = false;
            if (hits) { st.className = 'fstatus ok'; st.textContent = ar(hits) + ' من ' + ar(total); return; }
            st.className = 'fstatus none';
            const t1 = document.createElement('span');
            t1.textContent = 'لا توجد نتيجة لـ«' + q0 + '» في الصفحة دي. ';
            const a = document.createElement('a');
            a.href = '#/s/' + encodeURIComponent(q0);
            a.textContent = 'ابحث في كل الكتاب ›';
            st.append(t1, a);
        };
        const runFilter = () => {
            const q0 = f.value.trim();
            const q = norm(q0);
            const box = main.querySelector('#ptbox'); if (box) box.classList.toggle('filtering', !!q);
            let total = 0, hits = 0;
            main.querySelectorAll('[data-s]').forEach(el => {
                total++;
                const hit = !q || norm(el.dataset.s).includes(q);
                el.classList.toggle('hide', !hit);
                if (hit) hits++;
                if (hit && q && el.classList.contains('cd')) el.classList.add('open');
            });
            main.querySelectorAll('.ovg').forEach(g => {
                const any = Array.prototype.some.call(g.querySelectorAll('.cd'), c => !c.classList.contains('hide'));
                g.classList.toggle('hide', !!q && !any);
            });
            // fathers: mark the quotes that match, and bring the first one into view
            let first = null;
            main.querySelectorAll('.fqq').forEach(b => {
                const hit = !!q && norm(b.textContent).includes(q);
                b.classList.toggle('hit', hit);
                if (hit && !first) first = b;
            });
            showStatus(q0, hits, total);
            if (first) {
                const r = first.getBoundingClientRect();
                if (r.top < 64 || r.bottom > innerHeight - 40) first.scrollIntoView({ block: 'center' });
            }
        };
        f.oninput = runFilter;
        /* Enter: يقفل الكيبورد وينزّل على أول نتيجة — على الموبايل مفيش زرار بحث ظاهر */
        f.addEventListener('keydown', e => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            f.blur();
            if (!norm(f.value.trim())) return;
            const hitEl = [].slice.call(main.querySelectorAll('[data-s]')).filter(el => !el.classList.contains('hide'))[0];
            if (hitEl) hitEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    }
}

// ---------- chapter ----------
/* التبويب المفتوح يفضل ظاهر في شريطه (RTL) — ١٤ ديسمبر ٢٠٢٦ */
function centerTabs() {
    try {
        const strip = $app.querySelector('.tabs:not(.booktabs)') || $app.querySelector('.tabs');
        const on = strip && strip.querySelector('.tabt.on');
        if (!strip || !on || strip.scrollWidth <= strip.clientWidth + 4) return;
        try { on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' }); return; } catch (e) { }
        const sr = strip.getBoundingClientRect(), ar2 = on.getBoundingClientRect();
        if (ar2.left < sr.left - 1 || ar2.right > sr.right + 1) {
            strip.scrollLeft += (ar2.left - sr.left) - (sr.width - ar2.width) / 2;
        }
    } catch (e) { }
}
let curTab = 'text';   /* الافتتاحي «النص» (قرار أبونا ١٧ ديسمبر ٢٠٢٦ مساءً: النص أول تاب وأول حاجة يشوفها) */
let ptIndex = 0;
let pending = null;
/* ---------- aids de lecture ---------- */
const LHS = [1.15, 1.25, 1.4, 1.55, 1.7, 1.85, 2.05], LHD = 2;
/* v2 adds three tighter steps in front; the old stored index (0-3) maps +3, and the default (2.05) stays the default */
let lhIdx = store.get('ekhah-lh.v2', null);
if (lhIdx === null) { const o = store.get('ekhah-lh.v1', 1); lhIdx = Math.min(3, Math.max(0, o)) + 3; }
lhIdx = Math.min(LHS.length - 1, Math.max(0, lhIdx));
let rmode = !!store.get('ekhah-rmode.v1', false);
let sndOn = !!store.get('ekhah-snd.v1', true);    /* صوت تقليب الورق — شغّال افتراضيًا زي باقي التطبيقات */
const LEAF_MS = 690;                              /* = مدة sfx/turn.mp3 الحالية بالظبط (0.690 ثانية) */
let selVerses = {};
function applyRead() {
    document.documentElement.style.setProperty('--lh', LHS[lhIdx]);
    document.documentElement.classList.toggle('reading', rmode);
}
function updateRProg() {
    const bar = document.getElementById('rprogbar');
    if (!bar) return;
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (h > 0 ? Math.min(100, Math.max(0, scrollY / h * 100)) : 0) + '%';
}
addEventListener('scroll', updateRProg, { passive: true });
// ---------- «اسمع العظة»: عظات قناة يوتيوب المرتبطة بالإصحاح نفسه ----------
// sermons.json: { books: { <bookId>: { <chapter>: [{t:title, i:videoId, d:duration}] } } }
// لا يظهر الزر إلا إذا كان لهذا السفر وهذا الإصحاح عظة واحدة على الأقل.
let YT = null, ytTried = 0;
/* ١٩ ديسمبر ٢٠٢٦: الشبكة الأول — عظات القناة بتتحدّث كل يوم في الريبو، والكاش القديم كان بيقفل الجديد.
   أوفلاين: بنرجع لآخر نسخة مخزّنة، فمفيش أي كسر في الشغل من غير نت. */
async function getSermons() {
    if (YT || ytTried >= 2) return;
    ytTried++;
    try {
        const r = await fetch(DU('sermons.json'), { cache: 'no-store' });
        if (!r.ok) throw new Error('x');
        YT = await r.json();
        try {
            const dc = await caches.open(DATA_CACHE);
            dc.put(DU('sermons.json'), new Response(JSON.stringify(YT), { headers: { 'Content-Type': 'application/json' } })).catch(() => { });
        } catch (e) { }
    } catch (e) {
        try {
            const dc = await caches.open(DATA_CACHE);
            const c = await dc.match(DU('sermons.json'));
            YT = c ? await c.json() : null;
        } catch (e2) { YT = null; }
    }
}
const ytList = (bid, n) => (YT && YT.books && YT.books[bid] && YT.books[bid][n]) || [];
const ytURL = id => 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
/* ١٩ ديسمبر ٢٠٢٦ (طلب أبونا): العظة مسموعة مش مرئية — أيقونة صوت (سماعة) SVG بخط واحد،
   وصورة الحلقة بقت عنصر صغير جانب الزر مش بدل الأيقونة. */
const SND_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><path d="M4 15a2 2 0 0 0 2 2h1v-4H6a2 2 0 0 0-2 2z"/><path d="M20 15a2 2 0 0 1-2 2h-1v-4h1a2 2 0 0 1 2 2z"/></svg>';
const ytIco = id => `<span class="sndico" aria-hidden="true">${SND_SVG}</span><img class="ytthumb-sm" alt="" loading="lazy" decoding="async" src="thumbs/${encodeURIComponent(id)}.jpg" onerror="this.remove()">`;
function ytHTML(list) {
    if (!list || !list.length) return '';
    if (list.length === 1) {
        const v = list[0];
        return `<a class="ytb" href="${ytURL(v.i)}" target="_blank" rel="noopener noreferrer">${ytIco(v.i)}<span class="ytt"><span class="ytlbl">اسمع العظة</span><span class="ytd">${esc(v.d)}</span></span></a>`;
    }
    return `<div class="ytbox"><div class="ythd">${ytIco(list[0].i)}<span class="ytlbl">اسمع العظة</span><span class="ytn">${ar(list.length)} عظات</span></div>` +
        list.map(v => `<a class="ytr" href="${ytURL(v.i)}" target="_blank" rel="noopener noreferrer">${ytIco(v.i)}<span class="ytt"><span class="yttx">${esc(v.t)}</span><span class="ytd">${esc(v.d)}</span></span></a>`).join('') + '</div>';
}

let READIN = null;
async function getReadIn() {
    if (READIN) return READIN;
    /* سقف زمني: لو الملف علّق (أول فتحة على شبكة بطيئة) منقعدش نستناه — الشاشة كانت بتفضل هيكل فاضي.
       ١٨ ديسمبر ٢٠٢٦: المهلة بقت ٨ ثواني، ومعاها محاولة تانية قبل ما نرجع للكاش —
       أول فتحة عند المستخدم بتصادف تثبيت العامل وكل الطلبات بتبطأ. */
    for (let attempt = 0; attempt < 2 && !READIN; attempt++) {
        try {
            const ctl = new AbortController();
            const to = setTimeout(() => ctl.abort(), 8000);
            const r = await fetch('data/read-in.json', { signal: ctl.signal, cache: attempt ? 'reload' : 'default' });
            clearTimeout(to);
            if (r.ok) READIN = await r.json();
        } catch (e) { }
    }
    if (!READIN) { try { const c = await caches.match('data/read-in.json'); if (c) READIN = await c.json(); } catch (e) { } }
    if (!READIN) READIN = {};
    return READIN;
}
const AR_MONTH = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const fmtDay = d => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? (+m[3]) + ' ' + AR_MONTH[+m[2] - 1] : ''; };

/* A late bundle response must not redraw a chapter after the reader has left it. */
function chapterEntryBody(b, n, cnum) {
    return `<button class="pcard chp chpc" id="chpick" aria-expanded="false" aria-controls="chplist"><span class="pct"><span class="pck">الإصحاح</span><span class="pcn">${ar(cnum)} من ${ar(chTotal(b))}</span></span><span class="pcgo">اختر إصحاحًا ›</span></button><div class="chpl" id="chplist" hidden>${b.ch.map(c => { const k = ck(c), on = k === n; return `<a class="chchip${on ? ' r' : ''}" href="#/b/${b.id}/${k}">${ar(c.n)}${c.k ? '<i class="tagadd">تتمة يونانية</i>' : (c.add ? '<i class="tagadd">تتمة</i>' : '')}${on ? ' ✓' : ''}</a>`; }).join('')}</div>`;
}
/* ---------- شيب الآيات (١·٢·٣ يوحنا) — ٢٠ ديسمبر ٢٠٢٦ ----------
   تحت الآية وترجمتها: شيب صغيرة بالعناصر المرتبطة بالآية دي بس.
   مفيش ارتباط = مفيش شيب خالص (ولا مساحة فاضية). النص والترجمة ما بيتلمسوش. */
const TABPRE = new Set();
const VL_BOOKS = { jn1: 1, jn2: 1, jn3: 1 };
const VL_LABEL = { bg: 'الخلفيات', def: 'الدفاعيات', aq: 'العقيدة', sh: 'شواهد', fa: 'آباء', tf: 'تفسير', kat: 'قطمارس' };
const VL_ORDER = ['bg', 'def', 'aq', 'sh', 'fa', 'tf', 'kat'];
const VL_MAXCHIPS = 3;   /* ملغي ٣١ ديسمبر ٢٠٢٦ — مفيش سقف: كل الشيبات بتظهر (قرار أبونا). سايبينه عشان أي كود قديم بيشاور عليه */
let VLDATA = null;
/* ٢١ ديسمبر ٢٠٢٦: ملف روابط لكل سفر على حدة — تحميل خفيف على الطلب */
const VLCACHE = Object.create(null);
/* سطر المصدر: لاتيني وأرقام جوه سطر عربي بيتقلبوا (bidi) — ٢٠ ديسمبر ٢٠٢٦.
   كل مقطع لاتيني/أرقام بيتلف في <bdi dir="ltr"> معزول، فـ«Strong H6726» تفضل وحدة واحدة
   والنقطة تفضل في آخر السطر. */
function srcHTML(s) {
    const isAr = t => /[\u0600-\u06FF]/.test(t);
    const toks = String(s || '').split(/\s+/).filter(Boolean);
    let out = '', run = [];
    const flush = () => {
        if (!run.length) return;
        out += (out ? ' ' : '') + '<bdi class="ltr" dir="ltr">' + esc(run.join(' ')) + '</bdi>';
        run = [];
    };
    toks.forEach(t => {
        if (isAr(t)) { flush(); out += (out ? ' ' : '') + esc(t); }
        else run.push(t);
    });
    flush();
    return out;
}
/* ٢١ ديسمبر ٢٠٢٦: ملفات البيانات بقت .gz — فك الضغط في المتصفح (DecompressionStream)
   ولو المتصفح ما يدعمهاش، الشيب بيسكت بهدوء بدل ما الصفحة تتكسر. */
async function fetchGzJSON(url) {
    try {
        const r = await fetch(url);
        if (!r.ok) return null;
        const buf = new Uint8Array(await r.arrayBuffer());
        if (buf[0] === 0x1f && buf[1] === 0x8b) {
            if (typeof DecompressionStream !== 'function') return null;
            const ds = new DecompressionStream('gzip');
            const txt = await new Response(new Blob([buf]).stream().pipeThrough(ds)).text();
            return JSON.parse(txt);
        }
        return JSON.parse(new TextDecoder().decode(buf));
    } catch (e) { return null; }
}
const XRCACHE = Object.create(null), VXCACHE = Object.create(null);
function vBundleUrl(id) {
    if (typeof window.syncBundleUrl === 'function') return window.syncBundleUrl(id);
    return Promise.resolve('data/bundle/' + id + '.json.gz');
}
function getVerseLinks(bid) {
    /* ٢١ ديسمبر ٢٠٢٦: كان بيطلب vl-undefined.json.gz (٤٠٤) لما bid يبقى فاضي */
    if (!bid) return Promise.resolve({ chapters: {} });
    if (VLCACHE[bid]) return Promise.resolve(VLCACHE[bid]);
    /* ٢٦ ديسمبر ٢٠٢٦: بنكاش الـpromise الجارية نفسها، مش النتيجة بس.
       قبل كده كل نداء قبل ما الأول يخلص كان بيبدأ طلب شبكة جديد (شفنا ٣ طلبات لنفس الملف).
       والفشل ما بيتكاشش: المفتاح بيتشال عشان المحاولة الجاية تشتغل. */
    const p = vBundleUrl('vl-' + bid).then(u => fetchGzJSON(u)).then(function (d) {
        if (!d) { if (VLCACHE[bid] === p) delete VLCACHE[bid]; return { chapters: {} }; }
        if (VLCACHE[bid] === p) VLCACHE[bid] = d;
        return d;
    });
    VLCACHE[bid] = p;
    return p;
}
function getXR(bid) {
    if (!bid) return Promise.resolve({ chapters: {} });
    if (XRCACHE[bid]) return Promise.resolve(XRCACHE[bid]);
    /* ٢٦ ديسمبر ٢٠٢٦: بنكاش الـpromise الجارية نفسها، مش النتيجة بس.
       قبل كده كل نداء قبل ما الأول يخلص كان بيبدأ طلب شبكة جديد (شفنا ٣ طلبات لنفس الملف).
       والفشل ما بيتكاشش: المفتاح بيتشال عشان المحاولة الجاية تشتغل. */
    const p = vBundleUrl('xr-' + bid).then(u => fetchGzJSON(u)).then(function (d) {
        if (!d) { if (XRCACHE[bid] === p) delete XRCACHE[bid]; return { chapters: {} }; }
        if (XRCACHE[bid] === p) XRCACHE[bid] = d;
        return d;
    });
    XRCACHE[bid] = p;
    return p;
}
function getVX(bid) {
    if (!bid) return Promise.resolve({ chapters: {} });
    if (VXCACHE[bid]) return Promise.resolve(VXCACHE[bid]);
    /* ٢٦ ديسمبر ٢٠٢٦: بنكاش الـpromise الجارية نفسها، مش النتيجة بس.
       قبل كده كل نداء قبل ما الأول يخلص كان بيبدأ طلب شبكة جديد (شفنا ٣ طلبات لنفس الملف).
       والفشل ما بيتكاشش: المفتاح بيتشال عشان المحاولة الجاية تشتغل. */
    const p = vBundleUrl('vx-' + bid).then(u => fetchGzJSON(u)).then(function (d) {
        if (!d) { if (VXCACHE[bid] === p) delete VXCACHE[bid]; return { chapters: {} }; }
        if (VXCACHE[bid] === p) VXCACHE[bid] = d;
        return d;
    });
    VXCACHE[bid] = p;
    return p;
}
/* ٣١ ديسمبر ٢٠٢٦: بدل ما نحمّل vx-<سفر> كامل (١١٤ ك.ب لمتّى) عشان إصحاح واحد،
   بنجيب vxc-<سفر>-<إصحاح> (٣–٤ ك.ب) وبنرجع للسفر الكامل لو الإصحاح مش موجود.
   نفس الشكل الظاهر بالحرف — البيانات بس اللي بقت أصغر. */
const VXCCACHE = Object.create(null);
function getVXC(bid, n) {
    if (!bid || n == null) return getVX(bid);
    const key = bid + '.' + n;
    if (VXCCACHE[key]) return Promise.resolve(VXCCACHE[key]);
    const p = vBundleUrl('vxc-' + bid + '-' + n).then(u => fetchGzJSON(u)).then(function (d) {
        if (d && d.chapters) { VXCCACHE[key] = d; return d; }
        if (VXCCACHE[key] === p) delete VXCCACHE[key];
        return getVX(bid);          /* fallback: الحزمة الكاملة */
    }).catch(function () { return getVX(bid); });
    VXCCACHE[key] = p;
    return p;
}
function vChipHref(t, it) {
    if (t === 'aq') return '../bida3/#/aq/i/' + encodeURIComponent(it.b) + '/' + encodeURIComponent(it.id);
    if (t === 'def') return '/defa3iyat/#/i/' + encodeURIComponent(it.b || 'joh') + '/' + encodeURIComponent(it.id);
    return '#';
}
/* القايمة اللي بتفتح جوه الإصحاح لما تدوس على شيب — ٢٠ ديسمبر ٢٠٢٦.
   أبونا: «الشيب مش يطلّعنا لأقسام خارجية». الشيب بيفتح بنود الآية دي بس،
   والقايمة بتقفل وترجّعك لنفس مكانك في الإصحاح. */
var VSHEET = null;
function vCloseSheet() {
    var ov = document.getElementById('vsheetov');
    if (!ov) return;
    var y = +ov.dataset.y || 0;
    ov.remove();
    document.body.style.overflow = '';
    VSHEET = null;
    setScrollY(y);
}
function vOpenSheet(b, n, vn, t, items, showAll) {
    var CAP = 5;
    var all = items.slice();
    if (!showAll) items = items.slice(0, CAP);
    vCloseSheet();
    var y = getScrollY();
    var ov = document.createElement('div');
    ov.id = 'vsheetov';
    ov.className = 'vsheetov';
    ov.dataset.y = String(y);
    var rows = items.map(function (it) {
        var title = it.ti || it.id;
        if (t === 'bg') {
            var seg = String(it.id).split(':');
            var kind = seg[3] || '';
            var kname = kind === 'greek' ? 'كلمة يونانية' : (kind === 'hebrew' ? 'كلمة عبرانية' : 'خلفية');
            /* ١ يناير ٢٠٢٧: الرقم اللي كان بيتلزق بعد الكلمة هو ترتيب البند جوه الملف —
               ومكانه ده كان بيخلّي القارئ يحسبه رقم آية. اتشال. */
            var lbl = it.ti || kname;
            return '<li><button type="button" class="vsrow" data-vbg="' + esc(it.id) + '">' + esc(lbl) + '</button></li>';
        }
        var href = t === 'aq'
            ? '../bida3/#/aq/i/' + encodeURIComponent(it.b) + '/' + encodeURIComponent(it.id)
            : '/defa3iyat/#/i/' + encodeURIComponent(it.b || 'joh') + '/' + encodeURIComponent(it.id);
        return '<li><a class="vsrow" href="' + href + '">' + esc(title) + '</a></li>';
    }).join('');
    var more = (!showAll && all.length > CAP) ? '<li><button type="button" class="vsrow vsmore">وغيرها ' + esc(ar(all.length - CAP)) + '</button></li>' : '';
    ov.innerHTML = '<div class="vsheet" role="dialog" aria-modal="true" aria-label="' + VL_LABEL[t] + ' — الآية ' + esc(ar(vn)) + '">'
        + '<div class="vsheeth"><b>' + VL_LABEL[t] + ' — الآية ' + esc(ar(vn)) + '</b>'
        + '<button type="button" class="vsclose" aria-label="إغلاق">✕</button></div>'
        + '<ul class="vslist">' + rows + more + '</ul></div>';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    VSHEET = { b: b.id, n: n, vn: vn, t: t };
    ov.addEventListener('click', function (e) { if (e.target === ov) vCloseSheet(); });
    var cl = ov.querySelector('.vsclose');
    if (cl) cl.onclick = vCloseSheet;
    var vm = ov.querySelector('.vsm');
    if (vm) vm.onclick = function () { vOpenSheet(b, n, vn, t, all, true); };
    ov.querySelectorAll('[data-vbg]').forEach(function (btn) {
        btn.onclick = function () {
            var id = btn.getAttribute('data-vbg');
            vCloseSheet();
            var tb = document.querySelector('[data-tab="bg"]');
            if (tb) tb.click();
            setTimeout(function () { vScrollToBg(id, btn.textContent); }, 400);
        };
    });
}
/* ٢١ ديسمبر ٢٠٢٦ (قرار أبونا): الشيب يفتح نفس الشبهة/العقيدة جوه تاب «دفاعيات»/«عقيدة»
   في الإصحاح اللي البند عايش فيه — مفتوحة على طول، ومش بيرجع المستخدم يدوّر. */
function vOpenInTab(it, t) {
    if (!it) return;
    var bid = it.ob || it.b, cn = it.oc, idx = (it.i == null ? -1 : it.i);
    var b = BOOKS.find(function (x) { return x.id === bid; });
    if (!b || !cn) return;
    var ent = b.ch.find(function (c) { return ck(c) === String(cn); }) || b.ch[+cn - 1];
    if (!ent) return;
    var go = function () {
        curTab = (t === 'def') ? 'apolo' : 'apold';
        var key = posKey(b, ck(ent));
        savePos(key, { tab: curTab, ap: idx });
        viewChapter(b, ck(ent), true);
        var tries = 0;
        (function hunt() {
            var el = document.querySelector('.cd[data-i="' + idx + '"]');
            if (el) {
                el.scrollIntoView({ block: 'center' });
                el.classList.add('vl-hit');
                var hd = el.querySelector('.cd-h');
                if (hd && !el.classList.contains('open')) hd.click();
                return;
            }
            if (++tries < 12) setTimeout(hunt, 150);
        })();
    };
    var target = '#/b/' + bid + '/' + cn;
    if (location.hash !== target) { location.hash = target; setTimeout(go, 650); }
    else go();
}
/* ١ يناير ٢٠٢٧ (أبونا: «الآية تفتح على كلماتها فقط دون غيرها»): الضغط على كلمة بيفتح كارتها هي بالظبط.
   قبل كده الدالة كانت بتستقبل معرّف الكلمة وبتتجاهله وتروح لأول كارت في الإصحاح —
   فـ١٢٢٤١ ضغطة من ١٣٩٩١ كانت تفتح خلفية مش بتاعة الكلمة المضغوطة.
   مفيش بديل غلط: لو الكارت مش موجود بنقول للمستخدم بصراحة إن مفيش خلفية للكلمة دي. */
let PEND_BG = null;
function vBgMark(el) {
    el.scrollIntoView({ block: 'start' });
    el.classList.remove('hi'); void el.offsetWidth; el.classList.add('hi');
    setTimeout(function () { el.classList.remove('hi'); }, 2400);
}
function vBgFind(id) {
    var nodes = [].slice.call(document.querySelectorAll('.tfsec.kf'));
    for (var i = 0; i < nodes.length; i++) { if (nodes[i].getAttribute('data-id') === id) return nodes[i]; }
    return null;
}
/* التنفيذ بيتكرر بعد إعادة الرسم (خلفيات المشروع بتوصل بعدين) — عشان الضغطة ما تضعش */
function vBgApply() {
    if (!PEND_BG) return;
    var want = PEND_BG.id;
    var hit = vBgFind(want);
    if (hit) {
        vBgClearNotice();
        vBgMark(hit);
        PEND_BG = null;
        setTimeout(function () { var el = vBgFind(want); if (el && el.getBoundingClientRect().top < -40) vBgMark(el); }, 1200);
        return;
    }
    if (PEND_BG.tries++ < 24) { setTimeout(vBgApply, 150); return; }
    var label = PEND_BG.label;
    PEND_BG = null;
    vBgNoCard(label);
}
function vScrollToBg(id, label) {
    var want = String(id || '');
    if (!want) { var first = document.querySelector('.tfsec.kf'); if (first) vBgMark(first); return; }
    PEND_BG = { id: want, label: String(label || ''), tries: 0 };
    vBgApply();
}
function vBgClearNotice() {
    var b = document.querySelector('.khlist .kfnone');
    if (b && b.parentNode) b.parentNode.removeChild(b);
}
/* مفيش كارت للكلمة: رسالة صريحة بدل ما نفتح خلفية مش بتاعتها */
function vBgNoCard(label) {
    var list = document.querySelector('.khlist');
    if (!list) return;
    var box = list.querySelector('.kfnone');
    if (!box) {
        box = document.createElement('div');
        box.className = 'box kfnone';
        box.setAttribute('role', 'status');
        list.insertBefore(box, list.firstChild);
    }
    var who = String(label || '').trim();
    box.textContent = who
        ? 'مفيش خلفية محفوظة لـ«' + who + '» في هذا الإصحاح بعد.'
        : 'مفيش خلفية محفوظة للكلمة دي في هذا الإصحاح بعد.';
    box.scrollIntoView({ block: 'start' });
}
/* عدد بنود الدفاعيات المرتبطة بالإصحاح (من فهرس روابط الآيات) — ٢٠٢٦-١٢-٢٠.
   التاب كان ما يظهرش لسفر مالوش مادة apolo، مع إن عنده بنود دفاعيات في الفهرس. */
let VLDEF = {};
let VLDEF_READY = false;
/* ٢٠٢٦-١٢-٢٠: فهرس صغير (٥٩ ك) بعدد بنود الدفاعيات/العقيدة ووجود تابَي «ملخص» و«الخلفية».
   قبل كده كان التاب بيتقرر بعد تنزيل apch (٥٦٧ ك) + sum (٣٧٧ ك) + bg (٩٩ ك) — ~١ ميجا
   على المسار الحرج بتحارب صورة الغلاف والخط والنص. */
let TIDX = { ap: {}, sum: {}, bg: {} }, TIDX_READY = false;
const TIDX_P = (function () {
    try {
        return fetch('data/tabs-index.json').then(function (r) { return r.json(); })
            .then(function (d) { TIDX = d || TIDX; TIDX_READY = true; return TIDX; })
            .catch(function () { TIDX_READY = true; return TIDX; });
    } catch (e) { TIDX_READY = true; return Promise.resolve(TIDX); }
})();
function vldefBuild(d) {
    if (!d) return;
    VLDEF = {};
    const books = (d && d.books) || {};
    Object.keys(books).forEach(bid => {
        Object.keys(books[bid] || {}).forEach(cn => {
            let k = 0;
            const vs = books[bid][cn] || {};
            Object.keys(vs).forEach(vn => { (vs[vn] || []).forEach(x => { if (x.t === 'def') k++; }); });
            if (k) VLDEF[bid + '.' + cn] = k;
        });
    });
    VLDEF_READY = true;
}
function vldefList(b, n) {
    const d = VLCACHE[b.id]; if (!d) return [];
    const ch = ((d.chapters || {})[String(n)]) || {};
    const out = [];
    Object.keys(ch).forEach(vn => (ch[vn] || []).forEach(x => { if (x.t === 'def') out.push({ vn: vn, id: x.id, b: x.b || 'joh', ti: x.ti || x.id }); }));
    return out;
}
function vldefSection(b, n) {
    const list = vldefList(b, n);
    if (!list.length) return '';
    return '<h3 class="aph">دفاعيات مرتبطة بهذا الإصحاح <span class="aqhn">' + esc(String(list.length)) + '</span></h3>'
        + '<div class="secs">' + list.map(x =>
            '<a class="vsrow" style="display:block;margin:0 0 8px" href="/defa3iyat/#/i/' + encodeURIComponent(x.b) + '/' + encodeURIComponent(x.id) + '">'
            + '<b style="color:var(--wine,#6c1a26)">الآية ' + esc(ar(x.vn)) + '</b> — ' + esc(x.ti) + '</a>').join('')
        + '</div>';
}

function vBookName(bid) {
    const x = BOOKS.find(function (v) { return v.id === bid; });
    return x ? String(x.name).replace(/^سفر /, '').replace(/^إنجيل /, '').replace(/^رسالة /, '') : bid;
}
/* ٢١ ديسمبر ٢٠٢٦: الشواهد — بنود نص فان دايك من بيانات التطبيق وكل واحدة توديك لإصحاحها */
const SHCH = Object.create(null);
function getShChapter(bid, cn) {
    var k = bid + '-' + cn;
    if (SHCH[k]) return Promise.resolve(SHCH[k]);
    return vBundleUrl('chapter-' + k).then(function (u) { return fetchGzJSON(u); })
        .then(function (d) { SHCH[k] = d || {}; return SHCH[k]; });
}
function vOpenSh(b, n, vn, items) {
    vCloseSheet();
    var y = getScrollY();
    var ov = document.createElement('div');
    ov.id = 'vsheetov'; ov.className = 'vsheetov'; ov.dataset.y = String(y);
    var list = [];
    items.forEach(function (it) { (it.refs || []).forEach(function (r) { list.push(r); }); });
    var rows = list.map(function (r) {
        var nm = vBookName(r.b);
        var lbl = nm + ' ' + ar(r.c) + ': ' + ar(r.v) + (r.e ? '-' + ar(r.e) : '');
        return '<li><a class="vsrow" href="#/b/' + esc(r.b) + '/' + esc(String(r.c)) + '">' + esc(lbl) + '</a>'
            + '<p class="vstext" data-b="' + esc(r.b) + '" data-c="' + esc(String(r.c)) + '" data-v="' + esc(String(r.v)) + '" data-e="' + esc(String(r.e || '')) + '"></p></li>';
    }).join('');
    ov.innerHTML = '<div class="vsheet" role="dialog" aria-modal="true" aria-label="شواهد — الآية ' + esc(ar(vn)) + '">'
        + '<div class="vsheeth"><b>شواهد — الآية ' + esc(ar(vn)) + '</b><button type="button" class="vsclose" aria-label="إغلاق">✕</button></div>'
        + '<ul class="vslist">' + rows + '</ul>'
        + '<p class="vattr">الشواهد من OpenBible.info (CC-BY 4.0) — والقانونية الثانية من Catholic Cross References (ملك عام)</p></div>';
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    ov.addEventListener('click', function (e) { if (e.target === ov) vCloseSheet(); });
    var cl = ov.querySelector('.vsclose'); if (cl) cl.onclick = vCloseSheet;
    ov.querySelectorAll('a.vsrow').forEach(function (a) { a.onclick = function () { vCloseSheet(); }; });
    /* نص فان دايك لكل شاهد — تحميل على الطلب مع كاش (٢١ ديسمبر ٢٠٢٦) */
    ov.querySelectorAll('.vstext').forEach(function (el) {
        var rb = el.getAttribute('data-b'), rc = el.getAttribute('data-c');
        var rv = +el.getAttribute('data-v'), re = +el.getAttribute('data-e') || rv;
        getShChapter(rb, rc).then(function (d) {
            var ch = ((d || {})[rc]) || (((d || {})[rb] || {})[rc]) || {};
            var vs = ch.v || [];
            var pick = vs.filter(function (x) { return +x.n >= rv && +x.n <= re; });
            if (!pick.length) return;
            el.textContent = pick.map(function (x) { return String(x.t || ''); }).join(' ');
        });
    });
}
/* الآباء/التفسير/القطمارس: نفتح التاب المناسب ونروح على أقرب قسم للبند */
function vOpenTabSimple(b, n, t, it) {
    var map = { fa: 'fathers', tf: 'tafsir', kat: 'readin' };
    var tab = map[t]; if (!tab) return;
    var ent = b.ch.find(function (c) { return ck(c) === String(n); }) || b.ch[+n - 1];
    if (!ent) return;
    curTab = tab;
    savePos(posKey(b, ck(ent)), { tab: tab });
    viewChapter(b, ck(ent), true);
    var needle = String((it && it.ti) || '').slice(0, 18);
    var tries = 0;
    (function hunt() {
        var host = document.querySelector('main');
        var el = null;
        if (host && needle) {
            var cands = [].slice.call(host.querySelectorAll('.cd, .tfsec'));
            el = cands.filter(function (x) { return (x.textContent || '').indexOf(needle) >= 0; })[0] || null;
        }
        if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('vl-hit'); return; }
        if (++tries < 12) setTimeout(hunt, 150);
    })();
}
/* «+N»: باقي الأنواع في ورقة واحدة */
function vOpenMore(b, n, vn, groups) {
    vCloseSheet();
    var y = getScrollY();
    var ov = document.createElement('div');
    ov.id = 'vsheetov'; ov.className = 'vsheetov'; ov.dataset.y = String(y);
    var rows = groups.map(function (g) {
        return '<li><button type="button" class="vsrow" data-vmore="' + esc(g.t) + '">' + esc(VL_LABEL[g.t] + ' ' + g.items.length) + '</button></li>';
    }).join('');
    ov.innerHTML = '<div class="vsheet" role="dialog" aria-modal="true" aria-label="عناصر أخرى — الآية ' + esc(ar(vn)) + '">'
        + '<div class="vsheeth"><b>عناصر أخرى — الآية ' + esc(ar(vn)) + '</b><button type="button" class="vsclose" aria-label="إغلاق">✕</button></div>'
        + '<ul class="vslist">' + rows + '</ul></div>';
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    ov.addEventListener('click', function (e) { if (e.target === ov) vCloseSheet(); });
    var cl = ov.querySelector('.vsclose'); if (cl) cl.onclick = vCloseSheet;
    ov.querySelectorAll('[data-vmore]').forEach(function (btn) {
        btn.onclick = function () {
            var t = btn.getAttribute('data-vmore');
            var g = groups.filter(function (x) { return x.t === t; })[0];
            vCloseSheet();
            if (!g) return;
            if (t === 'def' || t === 'aq') { vOpenInTab(g.items[0], t); return; }
            if (t === 'sh') { vOpenSh(b, n, vn, g.items); return; }
            if (t === 'fa' || t === 'tf' || t === 'kat') { vOpenTabSimple(b, n, t, g.items[0]); return; }
            vOpenSheet(b, n, vn, t, g.items);
        };
    });
}
/* ---------- شيب الآيات — ٣١ ديسمبر ٢٠٢٦ (قرار أبونا) ----------
   «عايز حجمها يصغر وكل الشيبات تظهر تحت الآية، والشيب اللي يضغط عليه فقط هو اللي يتفتح،
    ويكون فيه زر رجوع بعد الفتح علشان نرجع للمكان تاني».
   ١) كل الأنواع بتظهر شيب — مفيش سقف ولا «+N».
   ٢) الضغط على شيب بيفتح بنوده هو بس، جوّه الآية نفسها (مش ورقة فوق الصفحة).
   ٣) جوّه المفتوح زر «رجوع» بيقفل البنود ويرجّع القارئ لنفس موضعه.
   الأسماء والترتيب زي ما هم (VL_ORDER · VL_LABEL) — مفيش أي تغيير في المحتوى. */
const VCHIPS_DATA = Object.create(null);   /* vkey → { رقم الآية: [مجموعات] } */
const VCHIPS_PEND = Object.create(null);
const VCHIPS_T = Object.create(null);
/* الإصحاح اللي على الشاشة فعلًا — عشان مؤقّتات إصحاح قديم ما تحقنش شيبه في إصحاح تاني */
function vChipsCurrent(b, n) {
    try {
        const m = String(location.hash || '').match(/#\/b\/([^\/]+)\/([^\/?]+)/);
        if (!m) return true;
        return m[1] === b.id && String(+m[2]) === String(+n);
    } catch (e) { return true; }
}
/* ٣١ ديسمبر ٢٠٢٦: القارئ بيعيد بناء نفسه بعد ما المواد الإضافية توصل، وده كان بيشيل الشيبات
   (قِسناها على اللايف: لاويين ١ طلعت صفر شيب، ويوحنا ١ طلعت ٧). فبعد ما البيانات تتكاش
   بنعيد الرسم كام مرة على أول ثانيتين — والرسم نفسه بيرجع فورًا لو الشيبات موجودة. */
function vChipsSchedule(b, n) {
    const vkey = b.id + '.' + n;
    (VCHIPS_T[vkey] || []).forEach(function (t) { clearTimeout(t); });
    VCHIPS_T[vkey] = [300, 900, 2000, 3500].map(function (ms) {
        return setTimeout(function () { vChipsRender(b, n); }, ms);
    });
}
/* ٣١ ديسمبر ٢٠٢٦: الشيبات كانت بتظهر بعد ما الحزم توصل (٤ ثواني على اللايف)، وأبونا
   بيفتح ويشوف آيات بدون شيبات فيفتكر إن مفيش آباء. فبقى الشيب بيتحط فورًا بحالة «بيتحمّل»
   مع رسم الآيات، ويتستبدل بالحقيقي أول ما البيانات توصل. */
function vChipsWaitCSS() {
    if (document.getElementById('vcWaitCSS')) return;
    try {
        const st = document.createElement('style');
        st.id = 'vcWaitCSS';
        st.textContent = '.vchip-wait{opacity:.55;border-style:dashed;animation:vcPulse 1.1s ease-in-out infinite}'
            + '@keyframes vcPulse{0%,100%{opacity:.35}50%{opacity:.75}}'
            + '@media (prefers-reduced-motion: reduce){.vchip-wait{animation:none;opacity:.55}}';
        document.head.appendChild(st);
    } catch (e) { }
}
function vChipsWait(b, n) {
    try {
        if (!vChipsCurrent(b, n)) return;
        vChipsWaitCSS();
        const nodes = document.querySelectorAll('#vlist [data-vn], .hy-v [data-vn]');
        const seen = [];
        [].slice.call(nodes).forEach(function (p) {
            const host = (p.closest && p.closest('.hy-v')) || p;
            if (seen.indexOf(host) >= 0) return;   /* كارت واحد لكل آية، مهما كان فيه أكتر من عنصر بـdata-vn */
            seen.push(host);
            if (host.querySelector('.vchips')) return;
            if (host.querySelector('.vchips-wait')) return;
            const row = document.createElement('span');
            row.className = 'vchips vchips-wait';
            const sp = document.createElement('span');
            sp.className = 'vchip vchip-wait';
            sp.textContent = 'بيتحمّل…';
            sp.setAttribute('aria-hidden', 'true');
            row.appendChild(sp);
            host.appendChild(row);
        });
    } catch (e) { }
}
function vChipsClearWait(b, n) {
    try {
        if (!vChipsCurrent(b, n)) return;
        [].slice.call(document.querySelectorAll('.vchips-wait')).forEach(function (el) {
            if (el.parentNode) el.parentNode.removeChild(el);
        });
    } catch (e) { }
}
function vChipsRender(b, n) {
    const vkey = b.id + '.' + n;
    if (!vChipsCurrent(b, n)) return;
    const byVerse = VCHIPS_DATA[vkey];
    if (!byVerse) return;
    Object.keys(byVerse).forEach(function (vn) {
        const groups = byVerse[vn] || [];
        const p = document.getElementById('v' + vn);
        if (!p || !groups.length) return;
        /* في شاشة القراءة الجديدة الآية جوّه كارت (.hy-v) — الشيبات تحت الكارت مش جوّه الفقرة */
        const host = (p.closest && p.closest('.hy-v')) || p;
        if (host.querySelector('.vchips')) return;
        const w = host.querySelector('.vchips-wait');
        if (w && w.parentNode) w.parentNode.removeChild(w);
        const row = document.createElement('span');
        row.className = 'vchips';
        groups.forEach(function (g) {
            const a = document.createElement('button');
            a.type = 'button';
            a.className = 'vchip vchip-' + g.t;
            a.textContent = VL_LABEL[g.t] + ' ' + g.items.length;
            a.setAttribute('aria-expanded', 'false');
            a.onclick = function (e) { e.preventDefault(); e.stopPropagation(); vChipToggle(b, n, +vn, g, a, host); };
            row.appendChild(a);
        });
        host.appendChild(row);
    });
    vChipsClearWait(b, n);
}
/* بنود الشيب — نفس عرض كل نوع زي ما كان في الورقة، بس جوّه الآية */
function vChipRows(b, n, vn, g) {
    const t = g.t;
    if (t === 'bg') {
        return g.items.map(function (it) {
            const seg = String(it.id).split(':');
            const kind = seg[3] || '';
            const kname = kind === 'greek' ? 'كلمة يونانية' : (kind === 'hebrew' ? 'كلمة عبرانية' : 'خلفية');
            /* ١ يناير ٢٠٢٧: شيلنا رقم الترتيب اللي كان بيتلزق بعد الكلمة (كان بيبان كأنه رقم آية) */
            const lbl = it.ti || kname;
            return '<button type="button" class="vprow" data-vbg="' + esc(it.id) + '">' + esc(lbl) + '</button>';
        }).join('');
    }
    if (t === 'sh') {
        const list = [];
        g.items.forEach(function (it) { (it.refs || []).forEach(function (r) { list.push(r); }); });
        return list.map(function (r) {
            const lbl = vBookName(r.b) + ' ' + ar(r.c) + ': ' + ar(r.v) + (r.e ? '-' + ar(r.e) : '');
            return '<a class="vprow" href="#/b/' + esc(r.b) + '/' + esc(String(r.c)) + '">' + esc(lbl) + '</a>'
                + '<p class="vstext" data-b="' + esc(r.b) + '" data-c="' + esc(String(r.c)) + '" data-v="' + esc(String(r.v)) + '" data-e="' + esc(String(r.e || '')) + '"></p>';
        }).join('');
    }
    if (t === 'fa') {
        return g.items.map(function (it) {
            return '<button type="button" class="vprow" data-vtab="fathers" data-vti="' + esc(it.ti || '') + '">' + esc(it.ti || it.id) + '</button>';
        }).join('');
    }
    if (t === 'tf') {
        return g.items.map(function (it) {
            return '<button type="button" class="vprow" data-vtab="tafsir" data-vti="' + esc(it.ti || '') + '">' + esc(it.ti || it.id) + '</button>';
        }).join('');
    }
    if (t === 'kat') {
        return g.items.map(function (it) {
            return '<button type="button" class="vprow" data-vtab="readin" data-vti="' + esc(it.ti || '') + '">' + esc(it.ti || it.id) + '</button>';
        }).join('');
    }
    /* دفاعيات / عقيدة: بنودهم عايشة في تطبيق تاني — بتفتح مكانها زي ما هي */
    return g.items.map(function (it) {
        const href = t === 'aq'
            ? '../bida3/#/aq/i/' + encodeURIComponent(it.b) + '/' + encodeURIComponent(it.id)
            : '/defa3iyat/#/i/' + encodeURIComponent(it.b || 'joh') + '/' + encodeURIComponent(it.id);
        return '<a class="vprow" href="' + href + '">' + esc(it.ti || it.id) + '</a>';
    }).join('');
}
function vChipWire(b, n, vn, g, panel) {
    panel.querySelectorAll('[data-vbg]').forEach(function (btn) {
        btn.onclick = function () {
            const id = btn.getAttribute('data-vbg');
            const tb = document.querySelector('[data-tab="bg"]');
            if (tb) tb.click();
            setTimeout(function () { vScrollToBg(id, btn.textContent); }, 400);
        };
    });
    panel.querySelectorAll('[data-vtab]').forEach(function (btn) {
        btn.onclick = function () {
            const tab = btn.getAttribute('data-vtab');
            const ti = btn.getAttribute('data-vti') || '';
            const it = (g.items.filter(function (x) { return String(x.ti || '') === ti; })[0]) || g.items[0];
            if (tab === 'tafsir') { vOpenTabSimple(b, n, 'tf', it); return; }
            if (tab === 'fathers') { vOpenTabSimple(b, n, 'fa', it); return; }
            vOpenTabSimple(b, n, 'kat', it);
        };
    });
    /* شواهد: نص فان دايك لكل شاهد — تحميل على الطلب مع كاش (٢١ ديسمبر ٢٠٢٦) */
    panel.querySelectorAll('.vstext').forEach(function (el) {
        const rb = el.getAttribute('data-b'), rc = el.getAttribute('data-c');
        const rv = +el.getAttribute('data-v'), re = +el.getAttribute('data-e') || rv;
        getShChapter(rb, rc).then(function (d) {
            const ch = ((d || {})[rc]) || (((d || {})[rb] || {})[rc]) || {};
            const vs = ch.v || [];
            const pick = vs.filter(function (x) { return +x.n >= rv && +x.n <= re; });
            if (!pick.length) return;
            el.textContent = pick.map(function (x) { return String(x.t || ''); }).join(' ');
        }).catch(function () { });
    });
}
function vChipClose(host) {
    const panel = host && host.querySelector('.vpanel');
    if (!panel) return;
    const chip = host.querySelector('.vchip.on');
    const anchor = panel.__anchor;
    panel.remove();
    if (chip) { chip.classList.remove('on'); chip.setAttribute('aria-expanded', 'false'); }
    /* الرجوع لنفس مكان القراءة: الشيب يرجع لنفس موضعه على الشاشة اللي كان عليه قبل الفتح */
    if (chip && typeof anchor === 'number') {
        const now = chip.getBoundingClientRect().top;
        const d = Math.round(now - anchor);
        if (d) setScrollY(getScrollY() + d);
    }
}
function vChipToggle(b, n, vn, g, chip, host) {
    const open = host.querySelector('.vpanel');
    const same = !!(open && open.dataset.t === g.t);
    if (open) {
        const c = host.querySelector('.vchip.on');
        if (c) { c.classList.remove('on'); c.setAttribute('aria-expanded', 'false'); }
        open.remove();
    }
    if (same) return;   /* ضغطة تانية على نفس الشيب = قفل */
    const panel = document.createElement('div');
    panel.className = 'vpanel';
    panel.dataset.t = g.t;
    panel.__anchor = chip.getBoundingClientRect().top;
    panel.innerHTML = '<div class="vpanel-h"><b>' + esc(VL_LABEL[g.t]) + ' — الآية ' + esc(ar(vn)) + '</b>'
        + '<button type="button" class="vpanel-back">رجوع</button></div>'
        + '<div class="vpanel-b">' + vChipRows(b, n, vn, g) + '</div>';
    host.appendChild(panel);
    chip.classList.add('on');
    chip.setAttribute('aria-expanded', 'true');
    const back = panel.querySelector('.vpanel-back');
    if (back) back.onclick = function (e) { e.preventDefault(); e.stopPropagation(); vChipClose(host); };
    vChipWire(b, n, vn, g, panel);
}
function vChipsMount(b, n) {
    /* ٣١ ديسمبر ٢٠٢٦: البيانات بتتحفظ مرة واحدة لكل إصحاح، والرسم بيتكرر على أي DOM جديد
       (شاشة القراءة بتعيد رسم نفسها عند تبديل التاب أو التنقّل). */
    const vkey = b.id + '.' + n;
    if (VCHIPS_DATA[vkey]) { vChipsRender(b, n); vChipsSchedule(b, n); return; }
    vChipsWait(b, n);
    if (VCHIPS_PEND[vkey]) { vChipsSchedule(b, n); return; }
    VCHIPS_PEND[vkey] = 1;
    Promise.all([getVerseLinks(b.id), getXR(b.id), getVXC(b.id, n)]).then(function (res) {
        const vl = res[0] || {}, xr = res[1] || {}, vx = res[2] || {};
        const ch = ((vl.chapters || {})[String(n)]) || {};
        const xch = ((xr.chapters || {})[String(n)]) || {};
        const vch = ((vx.chapters || {})[String(n)]) || {};
        const byVerse = {};
        const put = (vn, it) => { (byVerse[vn] = byVerse[vn] || []).push(it); };
        Object.keys(ch).forEach(vn => (ch[vn] || []).forEach(it => put(vn, it)));
        Object.keys(xch).forEach(vn => {
            const refs = xch[vn] || [];
            if (refs.length) put(vn, { t: 'sh', id: 'sh:' + b.id + ':' + n + ':' + vn, refs: refs });
        });
        Object.keys(vch).forEach(vn => {
            const o = vch[vn] || {};
            (o.fathers || []).forEach(x => put(vn, { t: 'fa', id: x.id, ti: x.ti, tx: x.tx, lnk: x.lnk }));
            (o.tafsir || []).forEach(x => put(vn, { t: 'tf', id: x.id, ti: x.ti, sec: x.sec }));
            (o.kat || []).forEach(x => put(vn, { t: 'kat', id: x.id, ti: x.ti }));
        });
        const out = {};
        Object.keys(byVerse).forEach(function (vn) {
            const groups = VL_ORDER.map(t => ({ t: t, items: byVerse[vn].filter(x => x.t === t) })).filter(g => g.items.length);
            if (groups.length) out[vn] = groups;
        });
        VCHIPS_DATA[vkey] = out;
        delete VCHIPS_PEND[vkey];
        /* ٣١ ديسمبر ٢٠٢٦: نجهّز بيانات الشيبات للإصحاح اللي بعده في الخلفية، عشان التنقّل يبقى فوري */
        try {
            if (window.syncPrefetch && +n < 200) {
                setTimeout(function () {
                    try { window.syncPrefetch('vx-' + b.id); } catch (e) { }
                }, 2500);
            }
        } catch (e) { }
        vChipsRender(b, n);
        vChipsSchedule(b, n);
    }).catch(function () { delete VCHIPS_PEND[vkey]; vChipsClearWait(b, n); });
}
window.vChipsMount = vChipsMount;
/* القارئ بيقول لنا كل مرة بيركّب نفسه — فالشيب بيركب معاه، مش قبل ما الـDOM النهائي يتبني */
(function vChipsHook() {
    function hook() {
        var H = window.CHHybrid;
        if (!H || typeof H.bind !== 'function' || H.__vcHooked) return false;
        var orig = H.bind;
        H.bind = function (host, ctx) {
            var r = orig.apply(this, arguments);
            try { if (ctx && ctx.b && ctx.n != null) vChipsMount(ctx.b, ctx.n); } catch (e) { }
            return r;
        };
        H.__vcHooked = 1;
        return true;
    }
    if (!hook()) {
        var tries = 0;
        (function again() { if (hook() || ++tries > 60) return; setTimeout(again, 50); })();
    }
})();

function chapterTextBody(b, n, ch, data, i, kjvBook) {
    const kjvCh = (kjvBook && kjvBook[String(n)]) || null;
    const kjvHas = !!(kjvCh && Object.keys(kjvCh).length);
    const prevN = i > 0 ? ck(data[i - 1]) : null, nextN = i < data.length - 1 ? ck(data[i + 1]) : null;
    /* الموجة ١ (٢٧ ديسمبر ٢٠٢٦): تحميل مسبق لحزمة الإصحاح اللي بعده بعد ٤ ثواني من الرسم،
       على Wi-Fi أو لو الحزمة متكاشة بس (الحجم مش بيتصرف على شبكة الموبايل). */
    try { if (nextN) setTimeout(function () { try { if (window.syncPrefetch) window.syncPrefetch('chapter-' + b.id + '-' + nextN); } catch (e) { } }, 4000); } catch (e) { }
    const prevL = i > 0 ? data[i - 1].n : null, nextL = i < data.length - 1 ? data[i + 1].n : null;
    const sel = selVerses[b.id + '.' + n] || [];
    return `<div class="rtools" role="group" aria-label="أدوات القراءة"><div class="rrow2"><button class="btn t-teal${rmode ? ' on' : ''}" id="rmbtn" aria-pressed="${rmode}" aria-label="وضع القراءة">${IC_EYE}<span>وضع القراءة</span></button><button class="btn${sndOn ? ' on' : ''}" id="sndbtn" aria-pressed="${sndOn}" aria-label="صوت تقليب الورق">${sndOn ? IC_SND : IC_SNDOFF}<span>صوت التقليب</span></button></div>${kjvHas ? `<div class="rrow2 kjvrow"><button class="btn${kjvOn ? ' on' : ''}" id="kjvbtn" aria-pressed="${kjvOn}" aria-label="${kjvOn ? 'إخفاء الترجمة الإنجليزية' : 'إظهار الترجمة الإنجليزية'}">${IC_KJV}<span>${kjvOn ? 'إخفاء الترجمة' : 'إظهار الترجمة'}</span></button></div>` : ''}</div><div class="rnav">${prevN ? navCard('#/b/' + b.id + '/' + prevN, 'pv', 'السابق', prevL) : ''}${nextN ? navCard('#/b/' + b.id + '/' + nextN, 'nx', 'التالي', nextL) : ''}</div><div class="rprog" aria-hidden="true"><i id="rprogbar"></i></div><input class="find" data-find="v" placeholder="ابحث في آيات الإصحاح" aria-label="بحث في النص"><p class="rhelp">اضغط على آية لتقرأها وتنسخها وتظلّلها، أو لتنتقل إلى النقطة والتفسير اللذان يشرحانها.</p><div id="vlist"${kjvOn ? ' class="kjv-on"' : ''}>${ch.v.map(v => `<p class="v${sel.includes(v.n) ? ' sel' : ''}" id="v${v.n}" data-vn="${v.n}" data-s="${esc(v.t)}"><b>${ar(v.n)}</b>${esc(v.t)}${kjvHas && kjvCh[v.n] ? `<span class="kjvt" dir="ltr" lang="en">${esc(kjvCh[v.n])}</span>` : ''}</p>`).join('')}</div>`;
}

/* ---------- R2 (الموجة الرابعة): صفحة الإصحاح على سطح القراءة المشترك ---------- */
var CH_BR = null, CH_BR_MO = null, CH_BR_RES = null;
function chReaderOld() { try { return /[?&]reader=old/.test(location.search); } catch (e) { return false; } }
function destroyChReader() {
  if (CH_BR_MO) { try { CH_BR_MO.disconnect(); } catch (e) { } CH_BR_MO = null; }
  /* الـhost نفسه لازم يتشال من body، مش بس محتواه — وإلا كل فتحة تسيب واحد وراها */
  [].slice.call(document.querySelectorAll('#brHost')).forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
  if (CH_BR_RES) { try { removeEventListener('resize', CH_BR_RES); } catch (e) { } CH_BR_RES = null; }
  if (CH_BR) { try { CH_BR.destroy(); } catch (e) { } CH_BR = null; }
  document.documentElement.removeAttribute('data-chreader');
  document.documentElement.removeAttribute('data-chp-panes');
}
/* عمود التفسير الجانبي: ١٢٨٠px + ٤٤٠px لكل عمود (٢×٤٤٠ + فاصل ٢٤ = ٩٠٤، فالشرطين بيتحققوا مع بعض) */
function companionFits() {
  try {
    if ((window.innerWidth || 0) < 1280) return false;
    var sc = document.querySelector('.br-scroll');
    if (!sc) return false;
    /* القارئ بيحجز هامش الفهرس على جنب؛ في وضع العمودين بنصفّره لـ١٦px لكل ناحية (buildCompanion) */
    var avail = sc.clientWidth - 32;
    /* الشرط الحقيقي: كل عمود لازم يفضل ٤٤٠px على الأقل بعد الفاصل ٢٤px */
    return (avail - 24) / 2 >= 440;
  } catch (e) { return false; }
}
function buildCompanion(art, b, n, ch, data, i) {
  if (!art || art.querySelector('.chp-panes')) return;
  var tabs = art.querySelector('.tabs');
  var wrap = document.createElement('div');
  wrap.className = 'chp-panes';
  var pT = document.createElement('section');
  pT.className = 'chp-pane chp-pane-t';
  pT.setAttribute('aria-label', 'نص الإصحاح ' + ar(n));
  pT.setAttribute('tabindex', '0');
  /* عمود النص للقراءة بس: من غير شرائح آيات ولا بحث ولا أدوات، ومفيش ids مكرّرة
     عشان ما يبقاش فيه أي مؤشر تفاعل مش مربوط. */
  var tmp = document.createElement('div');
  tmp.innerHTML = chapterTextBody(b, n, ch, data, i, null);
  ['.rtools', '.rnav', '.rprog', '.rhelp', '.fstatus', '.chend', '.actions', '.vchips', 'input.find'].forEach(function (sel) {
    [].slice.call(tmp.querySelectorAll(sel)).forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
  });
  [].slice.call(tmp.querySelectorAll('[id]')).forEach(function (el) { el.removeAttribute('id'); });
  pT.innerHTML = tmp.innerHTML;
  var pX = document.createElement('section');
  pX.className = 'chp-pane chp-pane-x';
  pX.setAttribute('aria-label', 'التفسير');
  pX.setAttribute('tabindex', '0');
  [].slice.call(art.children).forEach(function (el) {
    if (el === tabs || el === wrap) return;
    if (String(el.className || '').indexOf('chp-panes') >= 0) return;
    pX.appendChild(el);
  });
  wrap.appendChild(pT); wrap.appendChild(pX);
  art.appendChild(wrap);
  /* هامش الفهرس الجانبي بياخد ١٠٦px — في العمودين بناخد ١٦px بس لكل ناحية عشان كل عمود ياخد ٤٤٠px+ */
  var sc = document.querySelector('.br-scroll');
  if (sc) { sc.style.setProperty('padding-left', '16px', 'important'); sc.style.setProperty('padding-right', '16px', 'important'); }
  document.documentElement.setAttribute('data-chp-panes', '1');
}
/* ٢٥ ديسمبر ٢٠٢٦ (أبونا): «زر إظهار الترجمة ناقص».
   الزر كان جوّه .rtools، والقارئ بيخفي .rtools بالكامل — فالزر كان موجود في الـDOM ومش ظاهر.
   هنا بنحطه في صف أدوات القارئ نفسه، وبيكلّم نفس الحالة المحفوظة (ekhah-kjv.v1). */
function mountKjvToggle(host) {
  if (!host) return;
  var list = document.getElementById('vlist');
  if (!list || !list.querySelector('.kjvt')) return;
  var tools = host.querySelector('.br-tools');
  if (!tools || tools.querySelector('#brkjv')) return;
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'br-btn kjvbtn';
  b.id = 'brkjv';
  function paintKjv() {
    b.classList.toggle('on', !!kjvOn);
    b.setAttribute('aria-pressed', String(!!kjvOn));
    b.setAttribute('aria-label', kjvOn ? 'إخفاء الترجمة الإنجليزية' : 'إظهار الترجمة الإنجليزية');
    b.innerHTML = IC_KJV + '<span>' + (kjvOn ? 'إخفاء الترجمة' : 'إظهار الترجمة') + '</span>';
    list.classList.toggle('kjv-on', !!kjvOn);
    /* inline بـ!important: قاعدة reader.css `[data-reader] .br-article .kjvt{display:block!important}`
       بتغلب أي قاعدة في الورقة، والـinline هو اللي بيغلبها. */
    [].slice.call(list.querySelectorAll('.kjvt')).forEach(function (s) {
      s.style.setProperty('display', kjvOn ? 'block' : 'none', 'important');
    });
    var old = document.getElementById('kjvbtn');
    if (old) {
      old.classList.toggle('on', !!kjvOn);
      old.setAttribute('aria-pressed', String(!!kjvOn));
      old.innerHTML = IC_KJV + '<span>' + (kjvOn ? 'إخفاء الترجمة' : 'إظهار الترجمة') + '</span>';
    }
  }
  b.onclick = function (e) {
    e.preventDefault(); e.stopPropagation();
    kjvOn = !kjvOn;
    store.set('ekhah-kjv.v1', kjvOn);
    paintKjv();
  };
  paintKjv();
  var more = tools.lastElementChild;
  tools.insertBefore(b, more || null);
}
function mountChapterReader(b, n, cnum, data, i, ch) {
  if (chReaderOld() || !window.BAReader) return;
  var main = document.querySelector('#app main');
  if (!main) return;
  destroyChReader();
  var host = document.createElement('div');
  host.id = 'brHost';
  /* الـhost بيتعلّق على body مش جوه main: أي شريط تطبيق ثابت جوه #app بيكسب فوق أي z-index للقارئ
     طول ما القارئ جوه نفس الـstacking context. */
  document.body.appendChild(host);
  var art = document.createElement('div');
  art.className = 'ch-art';
  /* المحتوى اللي بيفضل: اختيار الإصحاح + تاب النص/الخلفية/… + النص + نهاية الإصحاح + الأزرار.
     أدوات التطبيق القديمة (rtools/rnav/rprog/find) بتتشال — القارئ هو اللي بيعرضها. */
  var drop = /rtools|rnav|rprog|(^|\s)find(\s|$)|fstatus|rhelp/;
  function absorb(el) {
    if (!el || el === host || el.parentNode !== main) return;
    var cls = String(el.className || '');
    if (drop.test(cls)) { el.style.display = 'none'; return; }
    art.appendChild(el);
  }
  [].slice.call(main.children).forEach(absorb);
  /* القارئ بياخد الرأس — نخفي رأس التطبيق بقاعدة CSS عشان ما ترجعش مع أي إعادة رسم */
  document.documentElement.setAttribute('data-chreader', '1');
  var prevN = i > 0 ? ck(data[i - 1]) : null;
  var nextN = i < data.length - 1 ? ck(data[i + 1]) : null;
  var items = b.ch.map(function (c) {
    var k = ck(c);
    return { title: 'الإصحاح ' + ar(c.n), href: '#/b/' + b.id + '/' + k, current: String(k) === String(n) };
  });
  CH_BR = window.BAReader.mount({
    root: host,
    appId: 'chapter',
    /* ٢٧ ديسمبر ٢٠٢٦: القارئ بيسلم ويستقبل **النسبة الحقيقية** للخط (١٤٠٪ في الافتراضي)،
       والتطبيق بيحوّلها لـ--z بتاعه، فبكرة الشيت بتعرض نفس اللي بيتطبّق. */
    initial: {
      theme: (document.documentElement.getAttribute('data-theme') === 'dark') ? 'dark' : 'light',
      font: Math.round(zoom * 1.4)
    },
    apply: {
      font: function (pct) {
        zoom = Math.max(50, Math.min(200, Math.round(pct / 1.4)));
        applyZoom();
      },
      /* ٣١ ديسمبر ٢٠٢٦: لو غيّر الوضع من ورقة «إعدادات القراءة» جوه القارئ، التطبيق يتبعه
         (أيقونة القمر فوق ووضع الصفحة كلها) — عشان ما يبقاش فيه وضعين متضاربين. */
      theme: function (v) {
        if (v !== 'dark' && v !== 'light') return;
        if (theme === v) return;
        theme = v;
        applyPrefs();
        store.set('ekhah-theme.v1', theme);
      }
    },
    captureScroll: true,
    title: b.name + ' — الإصحاح ' + ar(cnum),
    back: { href: '#/b/' + b.id, label: 'رجوع إلى ' + b.name },
    section: { id: b.id, title: b.name },
    position: { index: i, total: data.length, label: 'الإصحاح ' + ar(cnum) + ' من ' + ar(data.length) },
    index: { href: '#/b/' + b.id, title: 'إصحاحات ' + b.name, items: items },
    prev: { disabled: !prevN, href: prevN ? '#/b/' + b.id + '/' + prevN : null, label: 'الإصحاح السابق' },
    next: { disabled: !nextN, href: nextN ? '#/b/' + b.id + '/' + nextN : null, label: 'الإصحاح التالي' },
    actions: { search: true, share: true },
    /* ٢٥ ديسمبر ٢٠٢٦ (أبونا): بكرة التكبير في ورقة القارئ نفس بكرة شريط التطبيق */
    wheels: true,
    article: art,
    onPrev: function () { if (prevN) location.hash = '#/b/' + b.id + '/' + prevN; },
    onNext: function () { if (nextN) location.hash = '#/b/' + b.id + '/' + nextN; }
  });
  /* التابّات بقت محتوى جوه القارئ: نرفع شفافيتها بالـinline لأن قاعدة appbar.js
     (html[data-ui] .tabs{opacity:0!important}) بتكسب على أي قاعدة في الورقة. */
  mountKjvToggle(host);
  if (window.CHHybrid && window.CHHybrid.live) {
    try { window.CHHybrid.bind(host, { b: b, n: n, cnum: cnum, ch: ch, data: data, i: i }); } catch (e) { if (window.console) console.warn('hybrid bind', e); }
  }
  var tbEl = art.querySelector('.tabs');
  if (tbEl) {
    tbEl.style.setProperty('opacity', '1', 'important');
    tbEl.style.setProperty('transform', 'none', 'important');
    /* pointer-events لازم inline: قاعدة appbar.js (html[data-ui][data-reading] .tabs) تخصيصها أعلى
       من أي قاعدة في الورقة، وبتبلّع اللمس كله حتى لو الشكل ظاهر. */
    tbEl.style.setProperty('pointer-events', 'auto', 'important');
  }
  /* R2 (البند ٢): من ١٢٨٠px وطالع، التفسير جنب النص في عمودين — بعد التركيب عشان نقيس العرض المتاح فعليًا */
  if (curTab === 'tafsir' && ch && companionFits()) buildCompanion(art, b, n, ch, data, i);
  /* أي عنصر بيتضاف لـmain بعد التركيب (زي شريط الخطة) بيتنقل جوه المقال */
  CH_BR_MO = new MutationObserver(function (muts) {
    muts.forEach(function (m) { [].forEach.call(m.addedNodes, function (x) { if (x.nodeType === 1) absorb(x); }); });
  });
  CH_BR_MO.observe(main, { childList: true });
  /* القارئ بيلزم ياخد الشاشة بالظبط: أي زيادة بسيطة بتقصّ آخر شريط الأدوات */
  function fitReader() {
    /* position:fixed مش دايمًا بيسقط على الشاشة (أي transform/contain في سلف بيعمل containing block)،
       فبنقيس الإزاحة الفعلية ونصحّحها بالـtop، وبعدها نظبط الارتفاع على الشاشة. */
    host.style.top = '0px';
    host.style.height = '';
    var r0 = host.getBoundingClientRect();
    var dy = Math.round(r0.top);
    if (dy) host.style.top = (-dy) + 'px';
    host.style.height = Math.round(window.innerHeight) + 'px';
    var r = host.getBoundingClientRect();
    var over = Math.round(r.bottom - window.innerHeight);
    if (over > 0) host.style.height = Math.max(280, Math.round(r.height - over)) + 'px';
  }
  CH_BR_RES = fitReader;
  requestAnimationFrame(fitReader);
  setTimeout(fitReader, 350);
  addEventListener('resize', fitReader);
}

function bindVerseReader(b, n) {
    applyRead();
    /* ٣١ ديسمبر ٢٠٢٦ (قرار أبونا): الشيبات بقت تتركّب في شاشة القراءة كمان — كلها، تحت الآية. */
    vChipsMount(b, n);
    const lhb = document.getElementById('lhbtn');
    if (lhb) lhb.onclick = () => { lhIdx = (lhIdx + 1) % LHS.length; store.set('ekhah-lh.v2', lhIdx); applyRead(); lhb.innerHTML = lhLabel(); };
    const sndb = document.getElementById('sndbtn');
    if (sndb) sndb.onclick = () => {
        sndOn = !sndOn; store.set('ekhah-snd.v1', sndOn);
        sndb.classList.toggle('on', sndOn); sndb.setAttribute('aria-pressed', String(sndOn));
        sndb.innerHTML = (sndOn ? IC_SND : IC_SNDOFF) + '<span>صوت التقليب</span>';
        if (sndOn) leafSound(true);
    };
    const rmb = document.getElementById('rmbtn');
    if (rmb) rmb.onclick = () => { rmode = !rmode; store.set('ekhah-rmode.v1', rmode); applyRead(); rmb.classList.toggle('on', rmode); rmb.setAttribute('aria-pressed', String(rmode)); };
    /* زر الترجمة: بيقلب الحالة ويحفظها، والنص الإنجليزي ظاهر/مخفي بـCSS من غير إعادة رسم */
    const kjb = document.getElementById('kjvbtn');
    if (kjb) kjb.onclick = e => {
        /* ١٩ ديسمبر ٢٠٢٦: الزرار بيستبدل محتواه بنفسه، فالهدف بيبقى مفصول عن الصفحة
           ومستمع تقليب الصفحة من جنب الشاشة بيعدّيه وبيقلّب الإصحاح. الضغطة توقف هنا. */
        if (e && e.stopPropagation) e.stopPropagation();
        kjvOn = !kjvOn; store.set('ekhah-kjv.v1', kjvOn);
        kjb.classList.toggle('on', kjvOn); kjb.setAttribute('aria-pressed', String(kjvOn));
        kjb.setAttribute('aria-label', kjvOn ? 'إخفاء الترجمة الإنجليزية' : 'إظهار الترجمة الإنجليزية');
        kjb.innerHTML = IC_KJV + '<span>' + (kjvOn ? 'إخفاء الترجمة' : 'إظهار الترجمة') + '</span>';
        const vl = document.getElementById('vlist');
        if (vl) vl.classList.toggle('kjv-on', kjvOn);
    };
    $app.querySelectorAll('#vlist .v').forEach(v => v.onclick = () => { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { } openVerse(b, n, +v.dataset.vn); });
}
const RICH = new Set();
/* ١٩ ديسمبر ٢٠٢٦: إصحاحات اتعملها إعادة رسم مرة واحدة عشان زر الترجمة يظهر لو حزمة kjv وصلت متأخرة */
const KJV_LATE = new Set();
let chapterRender = 0;
/* ٢٠٢٦-١٢-٢٠: التنزيلات الخلفية تبدأ بعد load + وقت فراغ، مش وهي بتزاحم الغلاف والخط. */
function afterLoadIdle(fn, delay) {
    const go = function () { try { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 4000 }); else setTimeout(fn, 600); } catch (e) { setTimeout(fn, 600); } };
    const wait = function () { setTimeout(go, delay || 0); };
    if (document.readyState === 'complete') wait(); else window.addEventListener('load', wait, { once: true });
}
async function viewChapter(b, kIn, keepTab) {
  /* القارئ بيراقب main وينقل أي حاجة بتتضاف له جوه مقاله — لازم نفصل المراقب
     قبل أي إعادة رسم، وإلا محتوى التاب الجديد يتنقل لمقال القارئ القديم وmain يفضل فاضي. */
  if (CH_BR_MO) { try { CH_BR_MO.disconnect(); } catch (e) { } CH_BR_MO = null; }
  if (!TIDX_READY) { try { await Promise.race([TIDX_P, new Promise(r => setTimeout(r, 350))]); } catch (e) { } }
    const h = location.hash;
    const r = h.replace(/^#\/?/, '').split('/');
    if (!b || r[0] !== 'b' || r[1] !== b.id || r[2] !== String(kIn)) return;
    const seq = ++chapterRender;
    const current = () => h === location.hash && seq === chapterRender;
    NOTES = [];
    const ent = chByKey(b, kIn), cnum = ent ? ent.n : +kIn;
    const n = ent ? ck(ent) : String(kIn);   // مفتاح الإصحاح: رقمه، أو «3b» لو نسخة التتمة
    if (last && (last.b !== b.id || last.n !== n)) { last = { b: b.id, n }; store.set('ekhah-last.v1', last); } else if (!last) { last = { b: b.id, n }; store.set('ekhah-last.v1', last); }
    const key = posKey(b, n), st = getPos(key);
    window.__posKey = key;
    if (!keepTab) { curTab = st.tab || 'text'; ptIndex = st.pt || 0; }
    if (pending) { curTab = pending.tab || curTab; }
    topSub = 'الإصحاح ' + arsc(cnum) + (ent && ent.add ? ' (تتمة)' : '');
    /* قبل ما الهيكل يتغيّر: قيس منطقة القراءة عشان الورقة تعدي عليها */
    if (!keepTab && leafKey && leafKey !== b.id + '.' + n) {
        const oldN = +String(leafKey).split('.')[1];
        measurePage(!(b.id === String(leafKey).split('.')[0] && +n < oldN));
    }
    if (!keepTab) shell(esc(b.name), skeletonHTML(), '#/b/' + b.id);
    let data = b.ch, ch0 = null;
    try { ch0 = await getChapter(b, n); } catch (e) {
      /* 18 ديسمبر 2026: مفيش «تعذّر تحميل» غامض — المستخدم يعرف إن المحتوى لسه ما نزّلش، وفيه زرار ينزّله. */
      if (current()) {
        var host = $app.querySelector('main');
        if (host) {
          var off = (navigator.onLine === false);
          host.innerHTML = '<div class="box" id="needdl">'
            + '<p style="margin:0 0 6px;font-weight:700">لم يُنزَّل هذا الإصحاح على الجهاز بعد.</p>'
            + '<p style="margin:0 0 12px;line-height:1.7">'
            + (off ? 'أنت الآن بلا اتصال، فلم نتمكّن من تحميله.' : 'التحميل ما كملش.')
            + ' نزّل المحتوى مرة واحدة وأنت على الشبكة، وبعد ذلك تُفتح كل الأسفار بلا إنترنت.</p>'
            + '<button id="dlbtn" style="font:inherit;font-weight:700;padding:11px 18px;border:0;border-radius:12px;background:#0e3440;color:#fff">نزّل المحتوى</button>'
            + '<p id="dlmsg" style="margin:10px 0 0;font-size:.9rem;color:#6b5d4d"></p></div>';
          var dlb = host.querySelector('#dlbtn'), dlmsg = host.querySelector('#dlmsg');
          if (dlb) dlb.addEventListener('click', function () {
            /* 18 ديسمبر 2026: من غير نت الزرار ما يعملش حاجة صامتة — رسالة واضحة والزرار يفضل مفعّل. */
            if (navigator.onLine === false) {
              dlb.disabled = false; dlb.textContent = 'نزّل المحتوى';
              dlmsg.textContent = 'تحتاج اتصالًا لتنزيل المحتوى. عندما تعود الشبكة اضغط مرة أخرى.';
              return;
            }
            dlb.disabled = true; dlb.textContent = 'يُنزّل المحتوى…';
            dlmsg.textContent = 'اترك الصفحة مفتوحة حتى ينتهي.';
            var pr = window.chapterSyncAll ? window.chapterSyncAll() : Promise.reject(new Error('no-sync'));
            pr.then(function () {
              return window.chapterMissingCount ? window.chapterMissingCount() : 0;
            }).then(function (left) {
              if (left > 0) throw new Error('still-missing');
              dlb.textContent = 'تم التنزيل';
              dlmsg.textContent = 'تم التنزيل. سيُفتح الإصحاح الآن…';
              setTimeout(function () { location.reload(); }, 800);
            }).catch(function () {
              dlb.disabled = false; dlb.textContent = 'جرّب تاني';
              dlmsg.textContent = 'التنزيل ما كملش. جرّب تاني.';
            });
          });
        }
      }
      return;
    }
    if (!current()) return;
    const i = data.findIndex(c => ck(c) === n); if (i < 0 || !ch0) { location.hash = '#/b/' + b.id; return; }
    const ch = ch0, rd = (read[b.id] || []).some(x => String(x) === n), pr = ptread[b.id] || [];
    /* الوضع الجديد يفتح على «النص» دائمًا (قرار أبونا ١٧ ديسمبر ٢٠٢٦ مساءً) */
    if (!keepTab && !pending && isNewMode(ch)) curTab = 'text';
    if (!keepTab && curTab === 'text') {
        // Paint the same reading controls and Arabic verses first, even if extras stall without a JS error.
        $app.querySelector('main').innerHTML = chapterEntryBody(b, n, cnum) + chapterTextBody(b, n, ch, data, i, null);
        bindInteractions(b, null);
        bindVerseReader(b, n);
        updateRProg();
    }
    const after = (promise, ms, fallback) => Promise.race([promise, new Promise(resolve => setTimeout(() => resolve(fallback), ms))]);
    /* ١٨ ديسمبر ٢٠٢٦: المواد الإضافية (تفسير · دفاعيات · ملخص · خلفية · ترجمة) مش شرط لرسم النص.
       بنستناها ١.٢ ثانية بالكتير، وبعد كده بنرسم، ولو وصلت بعدها بنكمّل التابات والترجمة في الخلفية. */
    /* ١٨ ديسمبر ٢٠٢٦ (شبكة الموبايل): المواد الإضافية مش بتتطلبش إلا للتاب المفتوح، ولو التاب نص
       بنرسمه فورًا وبنجيب الترجمة والملخص بعدين. كانت بتتنزّل كلها مع النص فبتزاحمه على الشبكة البطيئة. */
    const richKey = b.id + '.' + n;
    const wants = t => curTab === t;
    const extras = Promise.all([
        wants('readin') ? after(getReadIn(), 2500, {}) : {},
        (wants('apolo') || wants('apold')) && b.ap ? getApoloCh(b, cnum).catch(() => null) : null,
        wants('apolo') && ap2Has(b) ? getApolo2(b).catch(() => null) : null,
        (wants('apolo') || wants('apold')) && window.aqRefs ? window.aqRefs().catch(() => null) : null,
        (wants('tafsir') || wants('text')) ? getKjv(b).catch(() => null) : null,
        {},
        wants('sum') ? getSum(b) : null,
        wants('bg') ? getBgFull(b) : null,
    ]);
    const [rinAll, apCh, ap2, aqData, kjvBookX] = wants('text')
        ? [{}, null, null, null, null]
        : await Promise.race([extras, new Promise(r => setTimeout(() => r([{}, null, null, null, null]), 1200))]);
    /* ١٩ ديسمبر ٢٠٢٦: تاب «النص» كان بياخد kjvBook = null دايمًا (اختصار ١٨ ديسمبر للسرعة)،
       فزر «إظهار الترجمة» ما كانش يظهر خالص. بنجيب الترجمة هنا بحد أقصى ١.٢ ثانية بعد الرسمة
       الأولى، ولو ما وصلتش في الوقت بنعيد الرسم مرة واحدة أول ما توصل. */
    const kjvBook = wants('text')
        ? await Promise.race([getKjv(b).catch(() => null), new Promise(r => setTimeout(() => r(null), 1200))])
        : kjvBookX;
    if (wants('text') && !kjvBook && !KJV_LATE.has(richKey)) {
        KJV_LATE.add(richKey);
        /* ٢٦ ديسمبر ٢٠٢٦: محاولات متتابعة (٣ ثواني بينها) بدل محاولة واحدة — على شبكة بطيئة
           الحزمة بتوصل بعد السباق، ولازم الزرار يظهر من غير ما المستخدم يعمل حاجة. */
        (function attempt(k) {
            getKjv(b).then(kj => {
                if (kj) { if (current() && !document.getElementById('kjvbtn')) viewChapter(b, n, true); return; }
                if (k > 0) setTimeout(() => attempt(k - 1), 3000);
            }).catch(() => { if (k > 0) setTimeout(() => attempt(k - 1), 3000); });
        })(4);
    }
    if (wants('text') && !keepTab && !RICH.has(richKey)) {
        RICH.add(richKey);
        afterLoadIdle(() => {
            Promise.all([getKjv(b).catch(() => null), getSum(b), getBgFull(b), getSermons().catch(() => null), getReadIn().catch(() => null)])
                .then(() => { if (current()) viewChapter(b, n, true); });
        }, 1200);
    }
    const rinRows = (rinAll || {})[b.id + ':' + n] || [];
    const ytB = ytHTML(ytList(b.id, cnum));
    /* ٢٠٢٦-١٢-٢٠: التابات (الخلفية · ملخص · دفاعيات) كانت ما تظهرش غير بعد فتح تاب تاني.
       بنجيب موادها في الخلفية مرة واحدة ونعيد الرسم، فالتابات تبقى كاملة من غير ما نلمس مسار الضغط. */
    if (!TABPRE.has(richKey)) {
        TABPRE.add(richKey);
        Promise.all([
            getVerseLinks().then(d => { vldefBuild(d); return d; }).catch(() => null)
        ]).then(() => { if (current()) viewChapter(b, n, true); }).catch(() => null);
    }
    const apIx = (TIDX.ap && TIDX.ap[b.id] && TIDX.ap[b.id][String(cnum)]) || null;
    const apO = Math.max((apCh && apCh.n && (apCh.objections || []).length) || 0, apIx ? apIx[0] : 0);
    const apD = Math.max((apCh && apCh.n && (apCh.doctrines || []).length) || 0, apIx ? apIx[1] : 0);
    const ap2ForCh = ((ap2 && ap2.book && ap2.book.objections) || []).filter(o => ap2InCh(o.title, cnum, b.ch.length));
    const aqForCh = (((aqData && aqData.byChapter) || {})[b.id + '.' + cnum] || []).length;
    /* ٢١ ديسمبر ٢٠٢٦ (أداء): السطر ده كان بيستنى فهرس الموسوعة (وباندل enc ~٧.٦MB) قبل ما يرسم تاب التفسير.
       بقى تأجيل بعد أول رسم — التفسير يظهر فورًا، والموسوعة توصل في الخلفية وتعيد الرسم مرة واحدة. */
    if (curTab === 'tafsir' && (ENC_MAP.state === undefined || ENC_MAP.state === 'loading')) afterPaintEnc(() => getEncMap().then(() => { if (curTab === 'tafsir' && current()) viewChapter(b, n, true); }));
    if (!current()) return;
    const tabs = tabsFor(ch, apO > 0 || ap2ForCh.length > 0 || (VLDEF[b.id + '.' + cnum] || 0) > 0, true, rinRows.length > 0, b.id, n);   /* تاب «عقيدة» في كل إصحاح (قرار ١٨ ديسمبر ٢٠٢٦) */
    if (!tabs.some(t => t[0] === curTab)) curTab = tabs.some(t => t[0] === 'text') ? 'text' : (tabs.some(t => t[0] === 'sum') ? 'sum' : tabs[0][0]);   /* الافتراضي «ملخص»، ولو مش موجود أول تاب */
    SRC_TXT = ch._src || {};
    let body = chapterEntryBody(b, n, cnum) + `<h2 class="ch-title">${esc(ch.t)}</h2>${ytB}<div class="tabs" role="tablist">${tabs.map(([v, l]) => `<button class="btn tabt${curTab === v ? ' on' : ''}" data-tab="${v}" role="tab">${TAB_ICON[v] || ''}<span style="white-space:nowrap">${l}</span></button>`).join('')}</div>`;

    if (curTab === 'text') {
        body += chapterTextBody(b, n, ch, data, i, kjvBook);
    } else if (curTab === 'readin') {
        const byDay = rinRows.slice().sort((a, z) => String(a.d).localeCompare(String(z.d)));
        body += '<div class="secs">' + byDay.map((r, j) => {
                const head = (r.y ? esc(r.y) : 'يوم من أيام السنة') + ' · ' + esc(r.s) + ' · ' + esc(r.k);
                const txt = '<p>' + esc(r.k) + ' — ' + esc(b.name) + ' <span class="numref">' + esc(r.r) + '</span></p>' + '<p class="cap">' + esc(fmtDay(r.d)) + '</p>';
                return cardSection(j, head, txt, j === 0, head + ' ' + r.r);
            }).join('') + '</div>'
            + '<p class="cap">التواريخ لسنة 2027، والقراءات تتكرر كل سنة بنفس الترتيب. المصدر: قطمارس الكنيسة كما في تطبيق «عظات يومية».</p>';
    } else if (curTab === 'bg' && isNewMode(ch)) {
        /* تاب «الخلفية» الموحّد (قرار أبونا ١٧ ديسمبر ٢٠٢٦): كل الخلفيات في تاب واحد —
           دراسات الكلمة العبرية/اليونانية والجغرافيا من data/bg-<bookId>.json كنوع «لغوية» و«جغرافية»،
           وخلفيات المشروع من data/khelfa-<bookId>.json بأنواعها التسعة. فلتر واحد وبحث واحد. */
        const BGF = Array.isArray(BG_FULL[b.id]) ? BG_FULL[b.id] : null;
        const ckey = String(n);
        const bgCh = BGF ? (BGF.find(x => String(x.k != null ? x.k : x.n) === ckey) || null) : null;
        if (KH_STATE[b.id] === undefined) getKhelfa(b).then(() => { if (curTab === 'bg') viewChapter(b, n, true); });
        const kfCh = (KH_STATE[b.id] === 'ok') ? ((KH_FULL[b.id] || []).find(x => String(x.k != null ? x.k : x.n) === ckey) || null) : null;
        const items = [];
        if (bgCh) {
            /* ١ يناير ٢٠٢٧: كل كارت بياخد معرّف مطابق لمعرّف شيب الآية نفسه
               (bg:<سفر>:<إصحاح>:<نوع>:<ترتيب ١>) عشان ضغطة الكلمة تفتح كارتها هي بالظبط. */
            const put = (arr, cat, kind) => (arr || []).forEach((x, i) => {
                if (!x || !(x.word || x.place || x.t)) return;
                items.push({ id: 'bg:' + b.id + ':' + ckey + ':' + kind + ':' + (i + 1), cat, h: String(x.word || x.place || ''), tr: String(x.translit || ''), verses: String(x.verses || ''), t: String(x.t || ''), src: String(x.src || ''), ar: String(x.ar_gloss || ''), en: String(x.en_gloss || '') });
            });
            put(Array.isArray(bgCh.hebrew) ? bgCh.hebrew : [], 'لغوية', 'hebrew');
            put(Array.isArray(bgCh.greek) ? bgCh.greek : [], 'لغوية', 'greek');
            put(Array.isArray(bgCh.geography) ? bgCh.geography : [], 'جغرافية', 'geography');
        }
        if (kfCh) (kfCh.sections || []).forEach((x, i) => {
            items.push({ id: 'kf:' + b.id + ':' + ckey + ':' + i, cat: String(x.cat || ''), h: String(x.h || ''), tr: '', verses: String(x.verses || ''), t: String(x.t || ''), src: String(x.src || ''), ar: String(x.ar_gloss || ''), en: String(x.en_gloss || '') });
        });
        const vstart = it => { const m = arDigit(it.verses).match(/\d+/); return m ? +m[0] : 9999; };
        /* ١ يناير ٢٠٢٧: البند اللي مالوش رقم آية صالح ما يتعرضش كأنه تابع لآية —
           بينزل في قسم «خلفيات عامة» آخر الإصحاح، وبيخرج من ترتيب الآيات. */
        const hasRef = it => /\d/.test(arDigit(it.verses));
        const withRef = items.filter(hasRef).sort((a, b) => vstart(a) - vstart(b));
        const noRef = items.filter(x => !hasRef(x));
        const counts = {}; items.forEach(x => { if (x.cat) counts[x.cat] = (counts[x.cat] || 0) + 1; });
        const shown = withRef.filter(x => khCat === 'all' || x.cat === khCat);
        const shownGen = noRef.filter(x => khCat === 'all' || x.cat === khCat);
        const chips = ['all'].concat(KH_CATS).map(c => {
            const n = c === 'all' ? items.length : (counts[c] || 0);
            const on = khCat === c;
            return `<button class="kfc${on ? ' on' : ''}" data-khcat="${c}" aria-pressed="${on ? 'true' : 'false'}">${c === 'all' ? 'الكل' : esc(c)}${n ? ` <span class="kfn">${ar(n)}</span>` : ''}</button>`;
        }).join('');
        /* نص الآية جوه كارت الكلمة: بنجيب الآيات من نص الإصحاح نفسه (ch.v) حسب مرجع الكارت.
           لو الكارت مالوش مرجع، مفيش نص آية — مفيش تخمين. */
        const verseText = ref => {
            const nums = arDigit(String(ref || '')).match(/\d+/g);
            if (!nums || !Array.isArray(ch.v)) return '';
            const from = +nums[0], to = nums.length > 1 ? +nums[1] : from;
            const out = ch.v.filter(v => { const n = +arDigit(String(v.n)); return n >= from && n <= to; });
            if (!out.length) return '';
            const one = v => `<p class="kfv"><b>${ar(v.n)}</b>${esc(v.t)}</p>`;
            /* المدى الطويل ما يبقاش صفحة (طلب أبونا ١٧ ديسمبر ٢٠٢٦): أول آية ظاهرة، والباقي بيتفتح بالضغط */
            if (out.length <= 3) return out.map(one).join('');
            return one(out[0]) + `<details class="kfvmore"><summary><span class="kfvm-l">باقي الآيات</span> <span class="kfvm-n">${ar(out.length - 1)}</span></summary>${out.slice(1).map(one).join('')}</details>`;
        };
        const cardHTML = x => {
            const ds = esc([x.h, x.verses, x.cat, x.t].join(' '));
            const paras = x.t.split(/\n+/).map(z => z.trim()).filter(Boolean).map(z => `<p>${refsHTML(z)}</p>`).join('');
            const vtxt = x.verses ? verseText(x.verses) : '';
            return `<section class="tfsec kf" data-id="${esc(x.id || '')}" data-s="${ds}">`
                + `<p class="kfmeta">${x.cat ? `<span class="kfcat">${esc(x.cat)}</span>` : ''}${x.verses ? `<span class="sumvs">الآيات ${esc(x.verses)}</span>` : ''}</p>`
                + (x.h ? `<h3 class="tfh" dir="auto">${esc(x.h)}${x.tr ? ` <span class="bgtr" dir="ltr">${esc(x.tr)}</span>` : ''}</h3>` : '')
                /* سطر المعنى (طلب أبونا ٢٠ ديسمبر ٢٠٢٦): عربي يمين · إنجليزي شمال · قبل الشرح.
                   لو الحقلين مش موجودين ما بنعرضش سطر فاضي. */
                + ((x.ar || x.en) ? `<p class="kfgloss"><span class="kfg-ar" dir="rtl">${esc(x.ar)}</span><span class="kfg-en" dir="ltr" lang="en">${esc(x.en)}</span></p>` : '')
                + vtxt
                + paras
                + (x.src ? `<p class="kfsrc">المصدر: ${srcHTML(x.src)}</p>` : '')
                + '</section>';
        };
        const cards = shown.map(cardHTML).join('');
        const genCards = shownGen.length
            ? `<p class="cap kfgencap">خلفيات عامة للإصحاح — بدون رقم آية</p>` + shownGen.map(cardHTML).join('')
            : '';
        const listHTML = (cards || genCards)
            ? cards + genCards
            : `<div class="box">${khCat === 'all' ? 'لا توجد خلفية لهذا الإصحاح بعد.' : `لا توجد خلفيات من نوع «${esc(khCat)}» في هذا الإصحاح.`}</div>`;
        body += `<div class="khwrap"><input class="find" data-find="jb" placeholder="ابحث في الخلفية" aria-label="بحث في الخلفية">`
            + `<div class="khchips" role="group" aria-label="نوع الخلفية">${chips}</div>`
            + `<div class="tfs khlist">${listHTML}</div></div>`;
    } else if (curTab === 'bg') {
        const jb = ch.jb;
        if (!jb) body += '<div class="box">لا توجد خلفية لهذا الإصحاح بعد.</div>';
        else {
            const openIdx = (st.bg == null ? 0 : st.bg);
            const cards = [];
            if (jb.ctx) cards.push(['الخلفية', `<p>${refsHTML(jb.ctx)}</p>`, jb.ctx]);
            if (jb.background) cards.push(['الخلفية التاريخية', `<p>${refsHTML(jb.background)}</p>`, jb.background]);
            if (jb.trad) cards.push(['التقليد اليهودي', `<p>${refsHTML(jb.trad)}</p>`, jb.trad]);
            if (jb.chr) cards.push(['قراءة آبائية', `<p>${refsHTML(jb.chr)}</p>`, jb.chr]);
            const srch = (jb.src_jewish || '') + ' ' + (jb.src_other || '');
            if (srcLines(jb)) cards.push(['المصادر', srcLines(jb), srch]);
            /* كروت الخلفية بمدى آيات (jb.cards): بتترسم بنفس شكل الكروت الحالية —
               نفس cardSection ونفس سطر المصدر. مفتاح u (رابط المصدر) مش بيتعرض خالص. */
            (Array.isArray(jb.cards) ? jb.cards : []).forEach(sc => {
                const ch2 = String((sc && sc.h) || '').trim();
                const vs2 = String((sc && sc.verses) || '').trim();
                const tx2 = String((sc && sc.t) || '').trim();
                const sr2 = String((sc && sc.src) || '').trim();
                if (!tx2 && !ch2) return;
                const ttl = ch2 + (vs2 ? (ch2 ? ' — ' : '') + vs2 : '');
                cards.push([ttl || 'خلفية', `<p>${refsHTML(tx2)}</p>` + (sr2 ? `<p class="kfsrc">المصدر: ${srcHTML(sr2)}</p>` : ''), ch2 + ' ' + vs2 + ' ' + tx2]);
            });
            const notes = (jb.note == null ? [] : (Array.isArray(jb.note) ? jb.note : [jb.note])).map(x => String(x).trim()).filter(Boolean);
            const noteHTML = notes.length ? `<div class="notecard" data-s="${esc(notes.join(' '))}"><span class="note-lbl">تنبيه</span>${notes.map(x => `<p>${refsHTML(x)}</p>`).join('')}</div>` : '';
            body += `<input class="find" data-find="jb" placeholder="ابحث في الخلفية" aria-label="بحث في الخلفية">${noteHTML}<div class="jb"><div class="secs">${cards.map((c, i) => cardSection(i, c[0], c[1], i === openIdx, c[2], ['t-teal', 't-gold', 't-indigo', 't-grey', 't-teal'][i % 5])).join('')}</div></div>`;
        }
    } else if (curTab === 'pts') {
        const fullPts = Array.isArray(ch.pts) ? ch.pts : null;
        const hasFull = !!(isNewMode(ch) && fullPts && fullPts.length);
        const useFull = ptSrc === 'pts' && hasFull;
        const PTS = useFull ? fullPts : (isNewMode(ch) ? ch.p : ch.pts);
        const total = PTS.length;
        if (ptIndex >= total) ptIndex = total - 1; if (ptIndex < 0) ptIndex = 0;
        const pct = total ? Math.round((ptIndex + 1) / total * 100) : 0;
        const seg = hasFull ? `<div class="ptseg" role="group" aria-label="مستوى تفصيل النقاط"><button class="seg${useFull ? '' : ' on'}" data-ptsrc="p" aria-pressed="${useFull ? 'false' : 'true'}">مختصر</button><button class="seg${useFull ? ' on' : ''}" data-ptsrc="pts" aria-pressed="${useFull ? 'true' : 'false'}">مفصّل</button></div>` : '';
        body += `<div class="ptbar"><span class="ptn" id="ptn">${ar(ptIndex + 1)} من ${ar(total)}</span>${seg}<button class="btn small" id="ptmode">${ptMode === 'one' ? 'عرض الكل' : 'واحد واحد'}</button></div><div class="prog"><i id="ptprog" style="width:${pct}%"></i></div>
        <input class="find" data-find="pt" placeholder="ابحث في نقاط الإصحاح" aria-label="بحث في النقاط">
        <div class="pts${ptMode === 'one' ? ' one' : ''}" id="ptbox">${PTS.map((p, j) => { const r = pr.includes(n + '.' + j); return `<div class="pt${r ? ' read' : ''}${j === ptIndex && ptMode === 'one' ? ' cur' : ''}" data-pt="${j}" role="button" tabindex="0" data-s="${esc(p.t)}"><span class="top"><span class="badge">${r ? '✓' : iso(ar(p.a) + (p.b !== p.a ? '–' + ar(p.b) : ''))}</span><span>${iconFor(p.t)}</span></span><span class="ptx">${refsHTML(p.t)}</span>${p.f && p.f.ar ? `<span class="pt-origin"><b>الأصل:</b> ${esc(p.f.ar)}${(() => { const _o = [p.f.who, p.f.work, p.f.loc].filter(x => x && String(x).trim()); return _o.length ? " — " + _o.map(esc).join(" · ") : ""; })()}</span>` : ''}${p.f && p.f.via === 'verse-level' ? (p.f.kind === 'coptic_writer' ? '<span class="pt-writer">تعليق مفسِّر</span>' : '<span class="pt-vlevel">سند على مستوى الآية</span>') : ''}${p.src ? `<span class="ptsrc">${esc(p.src)}</span>` : ''}</div>`; }).join('')}</div>
        <div class="pgnav" id="pgnav"><button class="btn" id="ptprev">السابق</button><button class="btn" id="ptnext">التالي</button></div>`;
    } else if (curTab === 'sum' && isNewMode(ch) && Array.isArray(SUM_FULL[b.id])) {
        const sumCh = SUM_FULL[b.id].find(x => String(x.n) === String(cnum) && (x.k || null) === (ch.k || null)) || SUM_FULL[b.id].find(x => String(x.n) === String(cnum));
        const SM = (sumCh && sumCh.points) || [];
        const mins = sumCh && sumCh.minutes;
        if (!SM.length) {
            body += '<div class="box">لا يوجد ملخص منشور لهذا الإصحاح بعد.</div>';
        } else {
            body += `<div class="tfs sumw">` + (mins ? `<p class="sumtot">${ar(mins)} دقائق قراءة للإصحاح</p>` : '') + SM.map((pt, pi) => {
                const hh = String(pt.h || '').trim();
                const vs = String(pt.verses || '').trim();
                const ff = Array.isArray(pt.fathers) ? pt.fathers.filter(Boolean) : [];
                const meta = [`<span class="sumnum">${ar(pi + 1)}</span>`, vs ? `<span class="sumvs">${esc(vs)}</span>` : ''].filter(Boolean).join(' · ');
                return `<section class="tfsec">${meta ? `<p class="summeta">${meta}</p>` : ''}`
                    + (hh ? `<h3 class="tfh" dir="auto">${esc(hh)}</h3>` : '')
                    + String(pt.t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${refsHTML(x)}</p>`).join('')
                    + (ff.length ? `<p class="tff">— ${ff.map(esc).join(' · ')}</p>` : '')
                    + `</section>`;
            }).join('') + `</div>`;
        }
    } else if (curTab === 'tafsir' && isNewMode(ch) && (TAFSIR_SPLIT[b.id] ? (!tafsirArr(b, n) && TF_CH_STATE[b.id + ':' + n] !== 'missing') : !Array.isArray(TAFSIR_FULL[b.id]))) {
        /* بنحمّل تفسير الإصحاح بس (أو بنستنى التحميل) */
        if (!TAFSIR_SPLIT[b.id] && TAFSIR_STATE[b.id] === undefined) { getTafsirFull(b).then(() => { if (curTab === 'tafsir') viewChapter(b, n, true); }); }
        body += `<div class="box tfload"><b>بنحمّل التفسير…</b></div>`;
        /* ٢٦ ديسمبر ٢٠٢٦: «المداخل المختارة» بتفضل ظاهرة وانت بتنزّل (من ch.tafseer —
           مش محتاجة الحزمة)، والرندر التلقائي بيحل مكانها أول ما التنزيل يخلص. */
        const TFsp = ch.tafseer || [];
        if (TFsp.length) body += `<div class="secs">` + TFsp.map((x, j) => cardSection(j, esc(x.father || 'التفسير'), `<p>${refsHTML(String(x.text || '').trim().replace(/^["«]\s*/, '').replace(/\s*["»]$/, ''))}</p>`, j === (st.open == null ? 0 : st.open), (x.father || '') + ' ' + (x.text || ''), 't-indigo')).join('') + `</div>`;
    } else if (curTab === 'tafsir' && isNewMode(ch) && Array.isArray(tafsirArr(b, n))) {
        const TARR = tafsirArr(b, n);
        const fullCh = TARR.find(x => String(x.n) === String(cnum) && (x.k || null) === (ch.k || null)) || TARR.find(x => String(x.n) === String(cnum)) || TARR[0];
        
        const SEC = (fullCh && fullCh.sections) || [];
        if (!SEC.length) {
            body += '<div class="box">لا يوجد تفسير كامل منشور لهذا الإصحاح بعد.</div>';
        } else {
            const INTERPS = tfInterpList(TARR);
            /* قرار أبونا ١٧ ديسمبر ٢٠٢٦: مفيش تابات فرعية خلاص — صف أزرار لكل مفسّر عنده مادة فعلية
               (ملطي · فكري · الموسوعة الكنسية · ذهبي الفم · كيرلس · أغسطينوس · أي أب تاني)، والمحتوى تحتهم. */
            /* ١ يناير ٢٠٢٧ (عيب: تاب «الموسوعة الكنسية» مش بيظهر خالص):
               تحميل فهرس الموسوعة كان مربوط بـsubTabBar، والدالة دي بقت مش مستدعاة من
               أي مكان، فالفهرس ما بيتحمّلش أبدًا وencHasBook بترجّع false على طول.
               هنا بنحمّله بعد أول رسم (وقت الخمول) ونعيد الرسم مرة واحدة لما يوصل. */
            if (ENC_MAP.state === undefined) {
                afterPaintEnc(function () {
                    getEncMap().then(function () { if (curTab === 'tafsir') viewChapter(b, n, true); });
                });
            }
            const hasEnc = encHasBook(b);
            const keys = INTERPS.map(x => x.key);
            if (hasEnc && keys.indexOf('enc') < 0) keys.push('enc');
            /* تاب لكل مفسّر باسم مفرد مختصر (قرار أبونا ١٨ ديسمبر ٢٠٢٦).
               الأسماء المتشابهة في البيانات (نفس الشخص برسم مختلف، أو نفس المصدر
               متكرر) بتتجمّع في تاب واحد، فمفيش تاب مكرر. */
            const GROUPS = [];
            keys.forEach(k => {
                const it = INTERPS.find(x => x.key === k) || { key: k, who: '', work: '' };
                const lb = tfShortOf(it);
                let g = GROUPS.find(x => x.label === lb);
                if (!g) { g = { label: lb, keys: [], it }; GROUPS.push(g); }
                g.keys.push(k);
            });
            const multi = GROUPS.length > 1;
            const selG = GROUPS.find(g => g.keys.indexOf(tfInterp) >= 0) || GROUPS[0];
            const sel = selG ? selG.keys[0] : keys[0];
            const shown = SEC.filter(sc => selG && selG.keys.indexOf(tfKeyOf(sc)) >= 0);
            const picker = multi ? `<div class="tfwho" role="group" aria-label="اختيار المفسّر">`
                + GROUPS.map(g => {
                    const nm = String((g.it && g.it.who) || TF_NAMES[g.keys[0]] || '').trim();
                    return `<button class="who${g === selG ? ' on' : ''}" data-tfinterp="${esc(g.keys[0])}" data-full="${esc(nm)}" aria-pressed="${g === selG ? 'true' : 'false'}">${esc(g.label)}</button>`;
                }).join('')
                + `<button class="who" data-tfmore hidden aria-label="كل المفسّرين">الباقي</button>`
                + `</div>` : '';
            /* تنضيف التكرار (طلب أبونا ١٨ ديسمبر ٢٠٢٦): القسم اللي بييجي بنفس النص حرفيًا
               وبنفس العنوان بيتعرض مرة واحدة. نص مختلف أو عنوان مختلف ما بيتشالش أبدًا. */
            const tfDedupe = arr => {
                const seen = new Map(), out = [];
                (arr || []).forEach(sc => {
                    const t = String(sc.t || '').trim();
                    if (!t) { out.push(sc); return; }
                    const sig = tfKeyOf(sc) + '\u0001' + t;
                    const prev = seen.get(sig);
                    const h2 = String(sc.h || '').trim();
                    if (!prev) { const keep = Object.assign({}, sc); seen.set(sig, keep); out.push(keep); return; }
                    /* نفس النص ونفس العنوان = مكرر بالحرف → الزيادة بتتشال */
                    if (String(prev.h || '').trim() === h2) return;
                    /* نفس النص الطويل بعنوان مختلف → قسم واحد، والعنوان التاني بيفضل كسطر مرجع
                       (قرار أبونا ١٨ ديسمبر ٢٠٢٦ — مفيش عنوان بيتضيّع) */
                    if (t.length >= 100) {
                        prev._alt = (prev._alt || []);
                        if (h2) prev._alt.push(h2);
                        return;
                    }
                    /* نص قصير متكرر بعنوان مختلف (لاويين ٢٣: نفس الآية في شهور مختلفة) — بيتساب زي ما هو */
                    out.push(sc);
                });
                return out;
            };
            const renderSecs = arr => {
                let lastKey = null, lastSrc = null;
                return tfDedupe(arr).map(sc => {
                    const paras = String(sc.t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${refsHTML(x)}</p>`).join('');
                    /* الاسم الكامل في المتن: قاعدة أبونا — التاب بس هو اللي بيتاختصَر.
                       والاسم بيتكتب مرة واحدة فوق أقسام الأب، مش تحت كل قسم (طلب أبونا ١٨ ديسمبر ٢٠٢٦). */
                    const f = String(sc.father || '').trim() || String(TF_NAMES[tfKeyOf(sc)] || '').trim();
                    const hTxt = String(sc.h || '').replace(/^\s*[.\-–]?\s*\d+\s*[.\-–)]\s*/, '').replace(/^\s*[)\]]\s*/, '').trim();
                    const vv = TF_VERSES[tfKeyOf(sc)] ? String(sc.verses || '').trim() : '';
                    let head = '';
                    if (multi && sel === 'all') {
                        const k = tfKeyOf(sc);
                        if (k !== lastKey) {
                            const it = INTERPS.find(x => x.key === k) || { key: k };
                            head = `<h2 class="tfinterp" dir="auto">${esc(tfLabel(it))}</h2>`;
                            lastKey = k;
                            lastSrc = f || lastSrc;   /* الاسم فوق القسم خلاص */
                        }
                    }
                    const srcLine = (f && f !== lastSrc) ? `<p class="tff tfsrc">المصدر: <bdi dir="auto">${esc(f)}</bdi></p>` : '';
                    if (f) lastSrc = f;
                    const altH = (sc._alt || []).map(x => String(x).replace(/^\s*[.\-–]?\s*\d+\s*[.\-–)]\s*/, '').replace(/^\s*[)\]]\s*/, '').trim()).filter(Boolean);
                    const altLine = altH.length ? `<p class="tfalt">أيضًا: <bdi dir="auto">${esc(altH.join(' · '))}</bdi></p>` : '';
                    return head + `<section class="tfsec">${srcLine}${hTxt ? `<h3 class="tfh" dir="auto">${esc(hTxt)}</h3>` : ''}${altLine}${vv ? `<p class="summeta"><span class="sumvs">الآيات ${esc(vv)}</span></p>` : ''}${paras}</section>`;
                }).join('');
            };
            /* رابط «النص الكامل لتفسير هذا الإصحاح» (طلب أبونا ١٨ ديسمبر ٢٠٢٦):
               مرة واحدة تحت أقسام المفسّر المختار، وبيتغيّر مع التاب. الأولوية لـsource_url
               بتاع أقسامه، وبعدها ch.url (وهو رابط تفسير القمص تادرس يعقوب ملطي، فما ينفعش
               يتحط تحت مفسّر تاني)، ولو الاتنين غابوا مفيش رابط — مش بنخترع واحد. */
            const srcCap = arr0 => {
                const arr = arr0 || [];
                const us = [...new Set(arr.map(x => String(x.source_url || '').trim()).filter(Boolean))];
                let u = us[0] || '';
                if (!u && arr.length && arr.every(x => tfKeyOf(x) === 'malaty')) u = String(ch.url || '').trim();
                if (!u) return '';
                return `<p class="cap tfsrclink"><a href="${esc(u)}" target="_blank" rel="noopener">النص الكامل لتفسير هذا الإصحاح</a></p>`;
            };
            if (selG && selG.keys.indexOf('enc') >= 0) {
                const extra = renderSecs(shown.filter(sc => tfKeyOf(sc) !== 'enc'));
                body += `<div class="tfwrap">${picker}${encBody(b, ch, cnum, n)}${extra ? `<div class="tfs">${extra}</div>` : ''}${srcCap(shown)}</div>`;
            } else {
                body += `<div class="tfwrap"><input class="find" data-find="tf" placeholder="ابحث في التفسير الكامل" aria-label="بحث في التفسير الكامل">${picker}<div class="tfs">${renderSecs(shown)}</div>${srcCap(shown)}</div>`;
            }
        }
    } else if (curTab === 'tafsir' && isNewMode(ch) && (TAFSIR_STATE[b.id] === 'loading' || TAFSIR_STATE[b.id] === undefined || TAFSIR_STATE[b.id] === 'error')) {
        
        if (TAFSIR_STATE[b.id] === undefined) { getTafsirFull(b).then(() => { if (curTab === 'tafsir') viewChapter(b, n, true); }); }
        if (TAFSIR_STATE[b.id] === 'error') {
            window.__tfRetry = () => { TAFSIR_STATE[b.id] = undefined; viewChapter(b, n, true); };
            body += `<div class="box"><b>تعذّر تحميل التفسير الكامل</b><br>حاول مرة أخرى — أو اقرأ المداخل المختارة أدناه.<br><button class="btn" onclick="window.__tfRetry&&window.__tfRetry()">إعادة المحاولة</button></div>`;
            const TFx = ch.tafseer || [];
            body += `<div class="secs">` + TFx.map((x, j) => cardSection(j, esc(x.father || 'التفسير'), `<p>${refsHTML(String(x.text || '').trim().replace(/^["«]\s*/, '').replace(/\s*["»]$/, ''))}</p>`, j === (st.open == null ? 0 : st.open), (x.father || '') + ' ' + (x.text || ''), 't-indigo')).join('') + `</div>`;
        } else {
            /* ٢٦ ديسمبر ٢٠٢٦: أثناء التنزيل بنعرض «المداخل المختارة» تحت سطر التحميل
               (مصدرها ch.tafseer من حزمة الإصحاح — مش محتاجة حزمة التفسير)، عشان
               أبونا يقرأ حاجة بدل شاشة فاضية، والرندر التلقائي بيحل مكانها لما توصل. */
            body += `<div class="box tfload"><b>بنحمّل التفسير الكامل…</b><br>في المرة الأولى فقط لكل سفر، ثم يبقى محفوظًا.</div>`;
            const TFp = ch.tafseer || [];
            if (TFp.length) body += `<div class="secs">` + TFp.map((x, j) => cardSection(j, esc(x.father || 'التفسير'), `<p>${refsHTML(String(x.text || '').trim().replace(/^["«]\s*/, '').replace(/\s*["»]$/, ''))}</p>`, j === (st.open == null ? 0 : st.open), (x.father || '') + ' ' + (x.text || ''), 't-indigo')).join('') + `</div>`;
        }
    } else if (curTab === 'tafsir' && isNewMode(ch)) {
        /* الوضع الجديد: [{father, text, ref, source_url}] — العنوان اسم الأب، والنص من غير التنصيص الحوليه */
        const stripQ = x => String(x || '').trim().replace(/^["«]\s*/, '').replace(/\s*["»]$/, '');
        
        const TF = ch.tafseer || [];
        const openT = st.open == null ? 0 : st.open;
        body += `<input class="find" data-find="tf" placeholder="ابحث في التفسير" aria-label="بحث في التفسير"><div class="secs">`
            + TF.map((x, j) => cardSection(j, esc(x.father || 'التفسير') + (TF.filter(y => (y.father || '') === (x.father || '')).length > 1 ? ' <span class="ptn">' + ar(j + 1) + '/' + ar(TF.length) + '</span>' : ''), `<p>${refsHTML(stripQ(x.text))}</p>`, j === openT, (x.father || '') + ' ' + (x.text || ''), 't-indigo')).join('')
            + `</div>`
            + (() => { const us = [...new Set(TF.map(x => x.source_url).filter(Boolean))]; return us.length ? `<p class="cap">المصادر: ${us.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${us.length > 1 ? 'المصدر ' + ar(i + 1) : 'النص الكامل'}</a>`).join(' · ')}</p>` : ''; })()
    } else if (curTab === 'tafsir') {
        
        const TAF = ch.secs;
        body += `<input class="find" data-find="tf" placeholder="ابحث في التفسير" aria-label="بحث في التفسير"><div class="secs">${TAF.map((s, j) => cardSection(j, `الآيات ${iso(esc(ar(s.r)))}${s.t ? ': ' + esc(s.t) : ''}`, String(s.p).split(/\n\n+/).map(x => `<p>${refsHTML(x)}</p>`).join(''), j === (st.open == null ? 0 : st.open), s.r + ' ' + (s.t || '') + ' ' + s.p)).join('')}</div>` + (ch.url ? `<p class="cap"><a href="${esc(ch.url)}" target="_blank" rel="noopener">اقرأ تفسير القمص تادرس يعقوب ملطي كاملًا</a></p>` : '');
    } else if (curTab === 'fathers') {
        // one card per Father, his quotes inside it, in the order they appear
        const fg = [];
        ch.fq.forEach((q, j) => {
            const who = String(q.who || q.w || 'قول').trim();
            let g = fg.find(x => x.who === who);
            if (!g) { g = { who: who, items: [] }; fg.push(g); }
            g.items.push({ q: q, j: j });
        });
        const cntLbl = n => n === 1 ? '' : (n === 2 ? ' (قولان)' : ' (' + ar(n) + ' أقوال)');
        body += `<input class="find" data-find="fq" placeholder="ابحث في أقوال الآباء" aria-label="بحث في الأقوال">` + (fg.length ? `<div class="secs">${fg.map((g, gi) => {
            const inner = g.items.map(i => {
                const s2 = String(i.q.src || i.q.s || '').trim();
                const sn = s2 ? srcSup(addSrcNote(g.who + '، ' + s2)) : '';
                return `<blockquote class="fqq">«${refsHTML(i.q.q)}»${sn}</blockquote>`;
            }).join('');
            return cardSection(gi, esc(g.who + cntLbl(g.items.length)), inner, gi === (st.fq == null ? 0 : st.fq), g.who + ' ' + g.items.map(i => String(i.q.src || i.q.s || '') + ' ' + i.q.q).join(' '), 't-indigo');
        }).join('')}</div>` : '<div class="box"><b>لا أقوال لهذا الإصحاح</b><br>لا يورد التفسير المنشور لهذا الإصحاح أقوالًا منسوبة للآباء، ولم نضف أي قول من عندنا.</div>');
    } else if (curTab === 'apolo' || curTab === 'apold') {
        const isO = curTab === 'apolo';
        const ownList = apCh ? (isO ? (apCh.objections || []) : (apCh.doctrines || [])) : [];
        /* الطبقة القديمة (apolo2) اتشالت من تاب الإصحاح — قرار أبونا ١٧ ديسمبر ٢٠٢٦: مفيش وسوم «تحفّظ» ولا «المصادر مختلفة» */
        const newList = [];
        const list = ownList;
        let apOut = '';
        const openIdx = st.ap == null ? -1 : st.ap;
        if (isO) {
            /* الطبقتين مع بعض: شبهات apolo2 الجديدة فوق، وشبهات الإصحاح من التفسير تحتها */
            if (newList.length || ownList.length) apOut += `<input class="find" data-find="ap" placeholder="ابحث في الشبهات والردود" aria-label="بحث في الدفاعيات">`;
            if (newList.length) apOut += `<h3 class="aph">شبهات وردود <span class="aqhn">${ar(newList.length)}</span></h3><div class="secs">${apoloBoxes(newList, 'o', openIdx, 0)}</div>`;
            if (ownList.length) apOut += `<h3 class="aph">${newList.length ? 'من تفسير الإصحاح' : 'شبهات وردود'} <span class="aqhn">${ar(ownList.length)}</span></h3><div class="secs">${apoloBoxes(ownList, 'o', openIdx, newList.length ? 1000 : 0)}</div>`;
            if (!newList.length && !ownList.length) apOut += `<div class="box">لا يوجد محتوى دفاعي لهذا الإصحاح بعد.</div>`;
        } else {
            /* قسم العقيدة داخل الإصحاح: العقائد المستخرجة من تفسير الإصحاح نفسه بس.
               البحث في كل العقائد مكانه تطبيق «بدع وهرطقات». */
            if (list.length) apOut += `<h3 class="aph">عقائد من تفسير الإصحاح</h3><input class="find" data-find="ap" placeholder="ابحث في العقائد" aria-label="بحث في العقيدة"><div class="secs">${apoloBoxes(list, 'd', st.ap == null ? -1 : st.ap, 0)}</div>`;
            /* مفيش عقائد مستخرجة من التفسير هنا: قسم «العقيدة» (aq.js) بيظهر تحت على طول، فمفيش داعي لصندوق فاضي */
            else apOut += '';
        }
        if (isO && VLDEF_READY && vldefList(b, n).length && !(apCh && (apCh.objections || []).length)) apOut = vldefSection(b, n) + apOut;
        body += `<div class="apw">${apOut}</div>` + (curTab === 'apold' && window.aqTabShell ? window.aqTabShell(b, n) : '');
    } else {
        body += `<div class="box app"><span class="app-lbl">تطبيق عملي</span><p class="app-txt">${refsHTML(ch.p)}</p></div>`;
    }
    body += notesHTML();
    if (curTab === 'text') {
        const pv2 = i > 0 ? ck(data[i - 1]) : null, nx2 = i < data.length - 1 ? ck(data[i + 1]) : null;
        const pv2L = i > 0 ? data[i - 1].n : null, nx2L = i < data.length - 1 ? data[i + 1].n : null;
        body += `<div class="chend"><div class="chend-t">وصلت إلى نهاية الإصحاح ${ar(cnum)}</div><div class="chend-b">${pv2 ? navCard('#/b/' + b.id + '/' + pv2, 'pv', 'السابق', pv2L) : ''}${nx2 ? navCard('#/b/' + b.id + '/' + nx2, 'nx', 'التالي', nx2L) : ''}</div><button class="btn ghost" id="rd2">${rd ? 'قرأتُ هذا الإصحاح ✓' : 'علّم أنني قرأته'}</button></div>`;
    }
    const fv = (fav[b.id] || []).some(x => String(x) === n);
    body += `<div class="actions"><button class="btn${fv ? ' on' : ''}" id="fv">${fv ? 'في المفضلة ★' : '☆ أضف إلى المفضلة'}</button></div><div class="actions"><a class="btn ghost" href="#/b/${b.id}">فهرس السفر</a></div>`;
    /* ٢٦ ديسمبر ٢٠٢٦ (قرار أبونا «١ موبايل ٢ ايباد»): شاشة القراءة الهجينة.
       تحت ٧٦٨px = الطبقات، ومن ٧٦٨ وطالع = الهامش الحي. لو الموديول مش موجود، البناء القديم زي ما هو. */
    /* ٢٦ ديسمبر ٢٠٢٦ (بلاغ الناشر): الـshell بيرسم وضع القراءة بس، فلو اشتغل في تاب تاني
       (الخلفية · ملخص · دفاعيات) محتوى التاب بيتبني ثم بيترمي. فالـshell في وضع «النص» فقط،
       وأي تاب تاني بياخد جسمه الأصلي زي ما هو. */
    if (window.CHHybrid && window.CHHybrid.on(ch) && curTab === 'text') {
        /* شريط التابات (تفسير · خلفية · دفاعيات · عقيدة) بيفضل موجود بنفس الماركب والـhandlers،
           وإلا المحتوى ده يبقى مش متاح من الشاشة الجديدة. */
        const hyTabs = '<div class="tabs" role="tablist">' + tabs.map(([v, l]) => `<button class="btn tabt${curTab === v ? ' on' : ''}" data-tab="${v}" role="tab">${TAB_ICON[v] || ''}<span style="white-space:nowrap">${l}</span></button>`).join('') + '</div>';
        body = window.CHHybrid.shell({ b: b, n: n, cnum: cnum, ch: ch, data: data, i: i, kjvBook: kjvBook, ytB: ytB, tabsB: hyTabs });
    }
    const earlyY = !keepTab ? getScrollY() : 0;
    const earlyPicker = !keepTab && document.getElementById('chpick')?.getAttribute('aria-expanded') === 'true';
    $app.querySelector('main').innerHTML = body;
    placeYt();
    if (curTab === 'apold' && window.aqMountTab) aqMountTab(b, n);

    $app.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { curTab = t.dataset.tab; savePos(key, { tab: curTab }); viewChapter(b, n, true); setScrollY(0); });
    $app.querySelectorAll('[data-subtab]').forEach(t => t.onclick = () => { encSub = t.dataset.subtab; viewChapter(b, n, true); setScrollY(0); });
    $app.querySelectorAll('[data-tfinterp]').forEach(t => t.onclick = () => { tfInterp = t.dataset.tfinterp; store.set('ekhah-tfinterp.v1', tfInterp); viewChapter(b, n, true); setScrollY(0); });
    /* صفّين بالكتير لتابات المفسّرين + زرار «الباقي» */
    const tfMore = $app.querySelector('.tfwho [data-tfmore]');
    if (tfMore) tfMore.onclick = openTfWhoSheet;
    fitTfWho();
    requestAnimationFrame(fitTfWho);
    if (!window.__tfWhoFit) {
        window.__tfWhoFit = 1;
        let tfT = null;
        addEventListener('resize', () => { clearTimeout(tfT); tfT = setTimeout(fitTfWho, 150); });
        addEventListener('keydown', e => { if (e.key === 'Escape') closeTfWhoSheet(); });
    }
    $app.querySelectorAll('[data-khcat]').forEach(t => t.onclick = () => { khCat = t.dataset.khcat; viewChapter(b, n, true); setScrollY(0); });
    /* الشريط بيتسحب لآخر تبويب مفتوح من غير ما الصفحة تتحرك (١٤ ديسمبر) */
    centerTabs();
    requestAnimationFrame(centerTabs);
    setTimeout(centerTabs, 260);
    const cardTab = curTab === 'tafsir' || curTab === 'fathers' || curTab === 'bg' || curTab === 'apolo' || curTab === 'apold';
    bindInteractions(b, cardTab ? key : null);
    if (cardTab) {
        $app.querySelectorAll('.cd').forEach(cd => {
            const h = cd.querySelector('.cd-h');
            h.onclick = () => { cd.classList.toggle('open'); const slot = curTab === 'tafsir' ? 'open' : (curTab === 'fathers' ? 'fq' : ((curTab === 'apolo' || curTab === 'apold') ? 'ap' : 'bg')); savePos(key, { [slot]: cd.classList.contains('open') ? +cd.dataset.i : -1 }); };
        });
    }
    if (curTab === 'pts') {
        const ptList = (ptSrc === 'pts' && isNewMode(ch) && Array.isArray(ch.pts) && ch.pts.length) ? ch.pts : (isNewMode(ch) ? ch.p : ch.pts);
        const total = ptList.length;
        const setPt = j => { ptIndex = Math.max(0, Math.min(total - 1, j)); savePos(key, { pt: ptIndex }); viewChapter(b, n, true); };
        const nx = document.getElementById('ptnext'), pv = document.getElementById('ptprev'), md = document.getElementById('ptmode');
        if (nx) nx.onclick = () => setPt(ptIndex + 1);
        if (pv) pv.onclick = () => setPt(ptIndex - 1);
        if (md) md.onclick = () => { ptMode = ptMode === 'one' ? 'all' : 'one'; store.set('ekhah-ptmode.v1', ptMode); viewChapter(b, n, true); };
        document.querySelectorAll('[data-ptsrc]').forEach(t => t.onclick = () => { ptSrc = t.dataset.ptsrc; store.set('ekhah-ptsrc.v1', ptSrc); ptIndex = 0; savePos(key, { pt: 0 }); viewChapter(b, n, true); setScrollY(0); });
        if (ptMode === 'one') {
            const cur = document.querySelector('.pt.cur');
            if (cur && st.pt != null) cur.scrollIntoView({ block: 'nearest' });
        }
        $app.querySelectorAll('[data-pt]').forEach(t => t.onclick = e => {
            if (e.target.closest('.ref')) return;
            const j = +t.dataset.pt, p = ch.pts[j]; const a = ptread[b.id] || []; const k = n + '.' + j;
            if (!a.includes(k)) { ptread[b.id] = [...a, k]; store.set('ekhah-ptread.v2', ptread); }
            ptIndex = j; savePos(key, { pt: j });
            curTab = 'text'; savePos(key, { tab: 'text' }); viewChapter(b, n, true).then(() => {
                let first = null;
                for (let v = +p.a; v <= +p.b; v++) { const el = document.getElementById('v' + v); if (el) { el.classList.remove('hi'); void el.offsetWidth; el.classList.add('hi'); first = first || el; } }
                if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        });
    }
    if (pending && pending.v) {
        const el = document.getElementById('v' + pending.v);
        if (el) { el.classList.add('hi'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }
    pending = null;
    /* الضغط على كلمة في الخلفية: لو الإصحاح أعاد الرسم، التوجيه بيكمل بعد الرسم */
    if (curTab === 'bg' && PEND_BG) setTimeout(vBgApply, 0);
    const kk = b.id + '.' + n;
    if (!keepTab && leafKey && leafKey !== kk) { leafSound(); leafIn(); }
    leafKey = kk;
    bindVerseReader(b, n);
    updateRProg();
    p2Mount();
    mountPlanStrip(b, n);
    /* كل التابّات جوّه سطح القراءة — مفيش تاب بيرجّع رأس التطبيق */
    mountChapterReader(b, n, cnum, data, i, ch);
    /* شاشة القراءة بتبني الـDOM بتاعها جوه mountChapterReader — فالشيب بيتحط بعدها */
    vChipsMount(b, n);
    const rb = document.getElementById('rd'); if (rb) rb.onclick = () => toggleReadDone();
    function toggleReadDone() {
        const a = read[b.id] || [];
        const next = a.includes(n) ? a.filter(x => x !== n) : [...a, n];
        const trial = Object.assign({}, read); trial[b.id] = next;
        if (!store.set('ekhah-read.v2', trial)) { notifySaveFail(); return; }
        read = trial;
        viewChapter(b, n, true);
    }
    const fb = document.getElementById('fv');
    if (fb) fb.onclick = () => {
        const a = fav[b.id] || [];
        const next = a.includes(n) ? a.filter(x => x !== n) : [...a, n];
        const trial = Object.assign({}, fav); trial[b.id] = next;
        /* الكتابة الأول — لو فشلت الزر يفضل «☆» وتظهر رسالة، والبيانات القديمة ما تتلمسش */
        if (!store.set('ekhah-fav.v1', trial)) { notifySaveFail(); return; }
        fav = trial;
        viewChapter(b, n, true);
    };
    const tb = document.getElementById('top'); if (tb) tb.onclick = () => setScrollY(0);
    const rd2 = document.getElementById('rd2'); if (rd2) rd2.onclick = () => toggleReadDone();
    if (curTab === 'text') {
        const mEl = $app.querySelector('main');
        mEl.dataset.pv = i > 0 ? ck(data[i - 1]) : '';
        mEl.dataset.nx = i < data.length - 1 ? ck(data[i + 1]) : '';
        if (!window.__swipeBound) {
            window.__swipeBound = true;
            const nav = to => { if (to) location.hash = location.hash.replace(/\/[^\/]+$/, '/' + to); };
            let sx = 0, sy = 0, st = 0;
            addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
            addEventListener('touchend', e => {
                const t = e.changedTouches[0]; const dx = t.clientX - sx, dy = t.clientY - sy;
                if (Date.now() - st > 800 || Math.abs(dx) < 70 || Math.abs(dy) > 60) return;
                const m2 = document.querySelector('#app main'); if (!m2) return;
                nav(dx < 0 ? m2.dataset.nx : m2.dataset.pv);
            }, { passive: true });
            addEventListener('keydown', e => {
                if (/input|textarea/i.test(document.activeElement.tagName)) return;
                const m2 = document.querySelector('#app main'); if (!m2) return;
                if (e.key === 'ArrowLeft') nav(m2.dataset.nx);
                if (e.key === 'ArrowRight') nav(m2.dataset.pv);
            });
            /* جنب الشاشة بيقلّب لنفس الصفحة اللي بيسحبها الـswipe */
            edgeTurn({
                go: dir => {
                    const m3 = document.querySelector('#app main');
                    if (!m3) return false;
                    const to = dir > 0 ? m3.dataset.nx : m3.dataset.pv;
                    if (!to) return false;
                    nav(to);
                    return true;
                }
            });
        }
    }
    if (earlyPicker) {
        document.getElementById('chpick')?.setAttribute('aria-expanded', 'true');
        const list = document.getElementById('chplist');
        if (list) list.hidden = false;
    }
    /* ٢٧ ديسمبر ٢٠٢٦: الرجوع لإصحاح كان مفتوح يرجّع لأول الصفحة — بقى يرجّع لمكان القراءة */
    if (!keepTab) setScrollY((st && st.y > 16) ? st.y : earlyY);
}

// ---------- search ----------
let searchTok = 0;
async function viewSearch(q) {
    NOTES = null;
    if (!norm(q)) {
        topSub = 'بحث في الكتاب المقدس';
        shell(esc('بحث في الكتاب المقدس'), `<input class="find" id="sq" type="search" placeholder="ابحث في الآيات والنقاط في كل الأسفار" aria-label="بحث" autocomplete="off" enterkeyhint="search"><div class="actions"><button class="btn" id="sgo" type="button">ابحث</button></div><p class="cap">اكتب كلمتين على الأقل، والبحث بيدوّر في الآيات والنقاط في كل الأسفار.</p>`, '#/');
        const sq = document.getElementById('sq'), sg = document.getElementById('sgo');
        const fire = () => { const v = (sq && sq.value || '').trim(); if (norm(v).length >= 2) location.hash = '#/s/' + encodeURIComponent(v); };
        if (sg) sg.onclick = fire;
        if (sq) { sq.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); fire(); } }; sq.focus(); }
        return;
    }
    const tok = ++searchTok, k = norm(q);
    topSub = 'بحث في الكتاب المقدس';
    shell(esc('نتائج البحث'), `<p class="cap">البحث عن «${esc(q)}»</p><div class="prog"><i id="sp"></i></div><p class="cap" id="sst">جارٍ البحث…</p><div id="sres" class="pts"></div>`, '#/');
    const out = []; let i = 0, skipped = 0;
    for (const b of BOOKS) {
        if (tok !== searchTok) return;
        i++; document.getElementById('sst').textContent = 'جارٍ البحث في ' + b.name + '…'; document.getElementById('sp').style.width = Math.round(i / BOOKS.length * 100) + '%';
        let data; try { data = await getBook(b); } catch (e) { skipped++; continue; }
        if (tok !== searchTok || !document.getElementById('sres')) return;
        for (const c of data) {
            const pt = c.pts.find(p => norm(p.t).includes(k));
            const v = pt ? null : c.v.find(x => norm(x.t).includes(k));
            if (pt || v) {
                /* الشاهد المقتبس بخط أتقل، والشرح أخف — أسهل في القراءة (١٤ ديسمبر) */
                const raw = String(pt ? pt.t : v.t);
                const body = esc(raw).replace(/^(&laquo;|«)([^«»]{2,300})((&raquo;)|»)/, (m, a, mid, b2, c) => '<b class="q">«' + mid + '»</b>');
                out.push(`<a class="pt" href="#/b/${b.id}/${ck(c)}"><span class="top"><span class="badge">${esc(b.name)} ${ar(c.n)}</span><span>${pt ? 'نقطة' : 'آية ' + ar(v.n)}</span></span>${body}</a>`);
            }
            if (out.length >= 80) break;
        }
        document.getElementById('sres').innerHTML = out.join('');
        if (out.length >= 80) break;
    }
    const spb = document.getElementById('sp');
    if (spb) { const box = spb.parentElement; if (box) box.remove(); }
    const st = document.getElementById('sst');
    if (!st || tok !== searchTok) return;
    st.textContent = (out.length ? `${ar(out.length)} نتيجة${out.length >= 80 ? ' (أول 80)' : ''}` : 'لا نتائج في الأسفار المتاحة.')
        + (skipped ? ` البحث غير كامل: ${ar(skipped)} سفر لم يتحمّل. افتح التطبيق مع اتصال بالإنترنت لتنزيل كل المحتوى.` : '');
}

// ---------- update + service worker ----------
let updateReady = null;
let updPending = false;
function showUpd() { updateReady = updateReady || true; markUpd(); }
function markUpd() {
    const b = document.querySelector('[data-act="upd"]');
    if (b) b.classList.toggle('hot', !!updateReady || !!updPending);
}
async function checkUpd() {
    let local = '';
    try { if (window.caches) { const ks = await caches.keys(); const k = ks.find(x => x.indexOf('ekhah-shell-') === 0); if (k) local = k.slice(12); } } catch (e) { }
    if (local) {
        try {
            const r = await fetch(new URL('sw.js', location.href).href + '?v=' + Date.now(), { cache: 'no-store' });
            if (r.ok) { const t = await r.text(); const m = t.match(/BUILD\s*=\s*'([^']+)'/); if (m && m[1] !== local) updPending = true; }
        } catch (e) { }
    }
    markUpd();
}
function setupSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
        const track = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { updateReady = w; showUpd(); } });
        if (reg.waiting && navigator.serviceWorker.controller) { updateReady = reg.waiting; showUpd(); }
        reg.addEventListener('updatefound', () => track(reg.installing));
        setInterval(() => reg.update().catch(() => { }), 6 * 3600 * 1000);
        checkUpd();
    }).catch(() => { });
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { reloaded = true; });
}
/* ملاحظة (١٤ ديسمبر): كان فيه مستمع hashchange تاني فوق بيعمل route() كمان،
   فكل تنقّل كان بيترسم مرتين وpending (تعليم الآية) بيتاكل في الرسمة التانية.
   المستمع الواحد اللي فوق كفاية. */
/* تنزيل كل الأسفار في الخلفية للأوفلاين (طلب أبونا ١٤ ديسمبر: «كل العظات تنزل مش الرقم
   الصغير ده» — ونفس المنطق على الأسفار). بيشتغل بعد أول رسم، ملف كل ٦٠ms، بيتخطى الموجود،
   وبيقف لو النت قطع. كل ملف بيتحفظ في كاش البيانات ekhah-data اللي بيفضل بين البيلدات. */
(async function init() {
    /* ٢٥ ديسمبر ٢٠٢٦ (أداء): تثبيت الـSW بينزّل books.json والغلاف والأيقونة (١٩٦KB).
       بقى يستنى لحد ما أول محتوى يظهر + ثانيتين، وأي حال بعد ١٢ ثانية عشان الأوفلاين ما يتأخرش. */
    try {
        var swGo = function () { try { setupSW(); } catch (e) { } };
        var swT = setInterval(function () {
            if (window.__pp) { clearInterval(swT); setTimeout(swGo, 3000); }
        }, 200);
        setTimeout(function () { clearInterval(swT); setTimeout(swGo, 0); }, 20000);
    } catch (e) { }
    /* هيكل تحميل فوري: أول فتحة على نت ضعيف كانت شاشة فاضية لحد ما الفهرس يوصل (١١ ديسمبر ٢٠٢٦) */
    if (!BOOKS.length) { try { shell(APPX, skeletonHTML(), '#/'); } catch (e) { } }
    try {
        let res = await (window.__boot && window.__boot.bi ? window.__boot.bi : fetch(DU('books-index.json'), { cache: 'no-cache' }).catch(() => null));
        let stub = true;
        if (!res || !res.ok) res = await caches.match('books-index.json');
        if (!res) { stub = false; res = await fetch(DU('books.json'), { cache: 'no-cache' }).catch(() => null); if (!res || !res.ok) res = await caches.match(DU('books.json')); }
        const j = await res.json(); BOOKS = j.books; BUILD = j.build;
        if (stub) BOOKS.forEach(b => { b._stub = 1; b.ch.forEach(c => { c.t = ''; c.g = ''; }); });
    } catch (e) { $app.innerHTML = '<p style="padding:20px">تعذر تحميل الفهرس. افتح التطبيق مرة واحدة مع اتصال بالإنترنت.</p>'; return; }
    /* ٢٤ ديسمبر ٢٠٢٦ — جسر آية من بيت أبويا (المرحلة ٣):
       بحث البيت بيفتح الإصحاح ويسيب رقم الآية معلّق في مساحة الجلسة، وهنا بنلاقطه
       قبل أول رسم فيتظلل ويوصل لوسط الشاشة بنفس آلية pending الموجودة.
       مفيش مسار عام جديد ومفيش تغيير في الرسم أو النص. */
    try {
        var pvKey = 'hub3-pending-verse.v1', pvRaw = sessionStorage.getItem(pvKey);
        if (pvRaw) {
            sessionStorage.removeItem(pvKey);
            var pv = JSON.parse(pvRaw);
            var ph = (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
            if (pv && pv.v && ph[0] === 'b' && ph[1] === pv.b && String(ph[2]) === String(pv.ch) && Date.now() - (+pv.t || 0) < 120000) {
                pending = { tab: 'text', v: String(pv.v) };
                /* الرسم بيحصل أكتر من مرة (النص الأول، وبعده المواد الإضافية)،
                   فالتظليل بيتأكد بعد الرسم لحد ما يستقر. مفيش لمس للرسم نفسه. */
                var pvWant = String(pv.v), pvTries = 0, pvScrolled = 0;
                (function pvApply() {
                    var el = document.getElementById('v' + pvWant);
                    if (el) {
                        if (!el.classList.contains('hi')) el.classList.add('hi');
                        /* السكرول بعد الرسم: بنحسب موضع الآية في الصفحة وننزّل عليه
                           مرة أول ما تظهر ومرة تانية بعد ما المواد الإضافية تستقر. */
                        var need = pvScrolled < 2 && (pvTries > 6 || pvScrolled === 0);
                        if (need) {
                            var r = el.getBoundingClientRect();
                            var visible = r.top > 80 && r.bottom < (window.innerHeight - 40);
                            if (!visible) {
                                var top = r.top + (window.pageYOffset || 0) - (window.innerHeight / 2) + Math.min(r.height / 2, 200);
                                try { setScrollY(Math.max(0, top)); } catch (e) { setScrollY(Math.max(0, top)); }
                            }
                            pvScrolled++;
                        }
                    }
                    if (++pvTries < 40) setTimeout(pvApply, 150);
                })();
            }
        }
    } catch (e) { }
    /* ٢٥ ديسمبر ٢٠٢٦ (أداء): خط الآية بيتطلب لحد ما الآية تترسم، فبيجي متأخر والآية بتترسم مرتين
       (والمرة التانية هي اللي بتتحسب LCP). بنطلبه بدري قبل الرسم عشان يكون جاهز. */
    try { if (document.fonts && document.fonts.load) { document.fonts.load('400 1em "Noto Naskh Arabic"'); document.fonts.load('700 1em "Aref Ruqaa"'); } } catch (e) { }
    /* ٢٥ ديسمبر ٢٠٢٦: الـCSS الحرج بيغطي البيت بس. أي فتحة مباشرة على إصحاح/سفر/بحث
       (رابط محفوظ أو مشارك) لازم يكون معاها الملف الكامل فورًا، وإلا القراية تظهر ناقصة التنسيق. */
    try { if ((location.hash || '').replace(/^#\/?/, '') !== '') loadFullCss(); } catch (e) { }
    route();
    try { window.__pp = 1; } catch (e) { }   /* أول محتوى اترسم — إشارة تأخير الـSW وv2.css */
    /* ٢٥ ديسمبر ٢٠٢٦ (أداء): v2.css الكامل (97KB) كان بيزاحم app.js والحزمة في أول ثانيتين.
       القواعد اللي بترسم البيت بقت جوّا الصفحة (crit-v2)، فبنبدأ تحميل الملف الكامل بعد أول رسم —
       بنفس الترتيب والتراكب بتاع الملفات الأصلية. */
    setTimeout(function () { try { if (!window.__pp) { window.__pp = 1; } loadFullCss(); } catch (e) { } }, 12000);
    if (BOOKS.some(b => b._stub)) setTimeout(loadFullBooks, 12000);
    checkUpd();
})();

/* ===== شاشة «عن التطبيق» ===== */
(function () {
  var wrap = document.createElement('div');
  wrap.id = 'aboutOverlay';
  wrap.hidden = true;
  wrap.innerHTML = '<div class="aboutbox" role="dialog" aria-modal="true" aria-label="عن التطبيق">'
    + '<div class="abouthead"><button type="button" class="aback" id="aboutClose" aria-label="رجوع">‹ رجوع</button><h2>عن التطبيق</h2></div>'
    + '<p class="aboutlead">تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ويصا</span> وهدفه مساعدة الكاهن والخادم في خدمتهم</p>'
    + '<p class="aboutrule">نعمل بروح الكنيسة القبطية الأرثوذكسية: فكر آبائها من مار مرقس حتى البابا تواضروس الثاني، وعلمائها وقديسيها ومدافعيها وطقوسها. وكل اقتباس منسوب لصاحبه: الأب، والعمل، والفصل أو العدد، والمصدر المنشور — ولا نسبة بلا مصدر.</p>'
    + '<h3>التطبيق</h3><p>تفسير الكتاب المقدس كله، سفرًا سفرًا، بنقاط مبسطة لكل إصحاح، مع الدفاعيات والعقائد وتطبيق عملي، ويعمل بدون إنترنت بعد التحميل.</p>'
    + '<h3>المصادر</h3><p>نص الآيات: ترجمة فان دايك (المصدر)، وبعض الأسفار القانونية الثانية من ترجمات أخرى كما في المصدر. التفسير من تفسير القمص تادرس يعقوب ملطي، مختصرًا مع رابط للنص الكامل.</p><p>نصوص الأسفار القانونية الثانية (يهوديت وسيراخ والحكمة) والمزمور ١٥١ مأخوذة من الترجمات الكاثوليكية العربية للكتاب المقدس (الترجمة اليسوعية): سيراخ والحكمة من الترجمة اليسوعية القديمة (١٨٧٧م)، ويهوديت والمزمور ١٥١ من الترجمة اليسوعية. نص الآيات الأساسي من ترجمة فان دايك (ebible.org).</p><p>الترجمة الإنجليزية: KJV، ومزمور ١٥١ بالإنجليزية من برنتون — الترجمة السبعينية الإنجليزية (١٨٥١)، لأنه غير موجود في KJV.</p>'
    + '<h3>الإصدار</h3><p class="aboutver" id="aboutVer">b56812aca0</p>'
    + '</div>';
  document.body.appendChild(wrap);
  function open() { wrap.hidden = false; wrap.scrollTop = 0; }
  function close() { wrap.hidden = true; }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#aboutBtn')) { e.preventDefault(); open(); }
    else if (t && t.id === 'aboutClose') { close(); }
  });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !wrap.hidden) close(); });
  fetch('sw.js').then(function (r) { return r.text(); }).then(function (t) { var m = t.match(/BUILD\s*=\s*'([^']+)'/); var v = document.getElementById('aboutVer'); if (m && v) v.textContent = m[1]; }).catch(function () {});
})();

/* ---------- المرحلة ٢: شريط تقدّم القراءة وزر أعلى الصفحة ---------- */
function p2Mount() {
    let bar = document.getElementById('p2bar'), top = document.getElementById('p2top');
    if (!bar) {
        bar = document.createElement('div'); bar.id = 'p2bar'; bar.setAttribute('aria-hidden', 'true');
        bar.innerHTML = '<i></i>'; document.body.appendChild(bar);
    }
    if (!top) {
        top = document.createElement('button'); top.id = 'p2top'; top.type = 'button'; top.setAttribute('aria-label', 'أعلى الصفحة');
        top.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
        top.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
        document.body.appendChild(top);
    }
    document.body.classList.add('p2');
    /* ٢٧ ديسمبر ٢٠٢٦: شاشة القراءة الجديدة بتتمرر جوّه #br-scroll مش في النافذة،
       فكانت scrollY دايمًا ٠ والزر مايظهرش أبدًا والضغط عليه مايعملش حاجة.
       بقى بيقيس من الحاوية اللي بتتمرر فعلًا، وبيسمع scroll بالـcapture عشان يلقطها. */
    const scroller = () => document.getElementById('br-scroll') || document.scrollingElement || document.documentElement;
    const p2Read = () => {
        const s = scroller();
        const max = Math.max(0, (s.scrollHeight || 0) - (s.clientHeight || 0));
        const at = (s === document.scrollingElement || s === document.documentElement) ? (window.scrollY || 0) : (s.scrollTop || 0);
        const h = s === document.scrollingElement || s === document.documentElement ? (document.documentElement.scrollHeight - innerHeight) : max;
        return { p: h > 0 ? Math.min(100, Math.max(0, (at / h) * 100)) : 0, at: at };
    };
    const p2Sync = () => {
        const f = document.getElementById('p2bar'); const t = document.getElementById('p2top');
        const r = p2Read();
        if (f && f.firstChild) f.firstChild.style.width = r.p.toFixed(1) + '%';
        if (t) t.classList.toggle('on', r.at > 420);
    };
    if (!window.__p2scroll) {
        window.__p2scroll = true;
        addEventListener('scroll', p2Sync, { passive: true, capture: true });
    }
    top.onclick = () => {
        const s = scroller();
        if (s === document.scrollingElement || s === document.documentElement) window.scrollTo({ top: 0, behavior: 'smooth' });
        else s.scrollTo({ top: 0, behavior: 'smooth' });
    };
    p2Sync();
}

/* ---------- صوت تقليب الورق (المرحلة ٢) ----------
   الصوت ملف واحد بنفس مدة الحركة بالظبط (0.633 ثانية) — من غير أي تمديد أو تغيير سرعة.
   الحركة (leafIn) مصمّمة على LEAF_MS، فالاتنين بيبدأوا ويخلصوا مع بعض. */
let leafKey = '', leafLast = 0, LEAF_OUT = null, LEAF_DIR = 1;
function leafSound(sample) {
    if (window.SFX_TURN !== true) return;   /* مفتاح صوت التقليب — shared/sfx-flag.js */
    if (!sndOn) return;
    if (!sample && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const now = Date.now();
    if (!sample && now - leafLast < 260) return;
    leafLast = now;
    const a = document.getElementById('sfxTurn');
    if (!a) return;
    try { a.pause(); a.currentTime = 0; a.volume = 0.55; const pr = a.play(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { }
}
/* لون الورقة: خلفية الصفحة على body مش على main */
function pageBG() {
    let c = '';
    try { c = getComputedStyle(document.body).backgroundColor; } catch (e) { }
    if (!c || /rgba\(0, 0, 0, 0\)|transparent/.test(c)) { try { c = getComputedStyle(document.documentElement).backgroundColor; } catch (e) { } }
    return c || '#f6efe2';
}

/* ورقة التقليب = الصفحة المعروضة كلها (قرار أبونا ١٧ ديسمبر ٢٠٢٦):
   عرض الشاشة كله، من تحت الهيدر الثابت لآخر الشاشة — مفيش شرايط ثابتة
   على الجنب ولا تحت. نفس الحساب في التطبيقات اللي بتقلب. */
  /* قرار أبونا: الورقة بتقلب من تحت الهيدر (false) ولا من أول بكسل (true) — سطر واحد */
  var PT_FULL_PAGE = true;
function pageFrame() {
    let top = 0, bottom = window.innerHeight;
    const hd = $app.querySelector('header.top') || document.querySelector('header.top');
    if (!PT_FULL_PAGE && hd) {
        const cs = getComputedStyle(hd);
        if (cs.position === 'fixed' || cs.position === 'sticky') {
            const hb = hd.getBoundingClientRect().bottom;
            if (hb > 0 && hb < bottom) top = Math.round(hb);
        }
    }
    return { top: top, left: 0, w: window.innerWidth, h: Math.max(160, bottom - top) };
}

/* بناخد صورة من الصفحة الظاهرة كلها قبل ما تتغير — الورقة بتشيلها */
function measurePage(fwd) {
    /* الورقة بقت صورة الشاشة كلها — المحرك في /shared/pageturn.js (١٧ ديسمبر ٢٠٢٦) */
    LEAF_DIR = fwd ? 1 : -1;
    LEAF_OUT = null;
    if (window.PageTurn) window.PageTurn.capture();
}

/* لون الورقة */
function pageBG() {
    let c = '';
    try { c = getComputedStyle(document.documentElement).backgroundColor; } catch (e) { }
    if (!c || /rgba\(0, 0, 0, 0\)|transparent/.test(c)) {
        try { c = getComputedStyle(document.body).backgroundColor; } catch (e) { }
    }
    return c && !/rgba\(0, 0, 0, 0\)/.test(c) ? c : '#f5efe3';
}

/* الورقة: عرض الشاشة كله، وفيها صورة الصفحة اللي بتخرج في مكانها بالظبط،
   حرفها الحر مقوّس، وظل ناعم عند الحرف، وظل تاني منفصل تحتها. */
function buildLeaf(gh) {
    const fr = pageFrame();
    const wrap = document.createElement('div');
    wrap.className = 'foldwrap ' + (gh.fwd ? 'outF' : 'outB');
    wrap.style.zIndex = '9000';
    wrap.style.top = fr.top + 'px';
    wrap.style.height = fr.h + 'px';
    const sheet = document.createElement('div');
    sheet.className = 'turnsheet';
    sheet.style.top = '0';
    sheet.style.left = '0';
    sheet.style.width = fr.w + 'px';
    sheet.style.height = fr.h + 'px';
    sheet.style.setProperty('--turn-back', pageBG());
    const shade = document.createElement('i');
    shade.className = 'turnshade';
    const leaf = document.createElement('div');
    leaf.className = 'turnleaf';
    const clip = document.createElement('div');
    clip.className = 'turnclip';
    const paper = document.createElement('div');
    paper.className = 'turnpaper';
    /* الصفحة اللي بتخرج بتبان على الورقة نفسها — مش ورقة فاضية بتعدي */
    if (gh.node) {
        const n = gh.node;
        n.style.position = 'absolute';
        n.style.top = (gh.top - fr.top) + 'px';
        n.style.left = gh.left + 'px';
        n.style.width = gh.w + 'px';
        n.style.height = gh.h + 'px';
        n.style.margin = '0';
        n.style.overflow = 'hidden';
        n.style.background = 'transparent';
        n.style.boxShadow = 'none';
        paper.appendChild(n);
    }
    clip.appendChild(paper);
    leaf.appendChild(clip);
    sheet.appendChild(shade);
    sheet.appendChild(leaf);
    wrap.appendChild(sheet);
    return { wrap, leaf };
}

/* ══════════════════════════════════════════════════════════════════
   ضغط على جنب الشاشة للتقليب (قرار أبونا ١٧ ديسمبر ٢٠٢٦)
   شمال الشاشة = الصفحة الجاية · يمينها = الصفحة اللي فاتت — الترتيب العربي
   (القراءة من اليمين للشمال). عرض المنطقة ٢٢٪ من عرض الشاشة، وبارتفاع
   المحتوى الظاهر. مش بتشتغل على زرار أو لينك أو حقل إدخال أو تحديد نص،
   ولا على سحب/تمرير، ولا على الهيدر/الفوتر الثابتين، ولا وفيه مودال مفتوح.
   ══════════════════════════════════════════════════════════════════ */
function edgeTurn(opt) {
    const EDGE = 0.22, MOVED = 12, LONG = 600, GAP = 380;
    let down = null, last = 0;
    const SKIP = 'a,button,input,select,textarea,summary,label,[role="button"],[contenteditable="true"],' +
        '.btn,.vref,.vbox,.verse,.tfig,.choice,.choices,.reveal,.ansbox,.pbtn,.scard,.qitem,.tocn,' +
        '.rdpart,.rdidx,.rdbtn,.appbar,.bar,.foot,footer,header,.sheet,.sov,.dw,.datewheel,.modal,.updpill,.totop,.foldwrap,' +
        /* ٢٧ ديسمبر ٢٠٢٦: ورق القارئ المشترك (.br-sheet) مش من عيلة .sheet، فضغطة على
           بكرة حجم الخط جوّاه كانت بتتقرأ تقليب إصحاح (٦ → ٧) والشيت بيتقفل. */
        '.br-sheet,.br-scrim,.br-find,[aria-modal="true"]';
    function inside(el, x, y) {
        const fr = pageFrame();
        if (y < fr.top - 2 || y > fr.top + fr.h + 2) return false;
        if (el && el.closest && el.closest(SKIP)) return false;
        return true;
    }
    function blocked() {
        try {
            if (opt.blocked && opt.blocked()) return true;
            /* ٢٧ ديسمبر ٢٠٢٦: كان بيقرا **أول** عنصر مطابق بس، فأي مودال مخفي في أول
               الصفحة كان بيخلّي الفحص يفشل والورقة المفتوحة ما بتحجبش التقليب.
               بقى بيفحص كل المطابقين، وأي واحد ظاهر بيمنع التقليب. */
            const list = document.querySelectorAll('[role="dialog"],.sheet:not([hidden]),.modal,.sov:not([hidden]),.dw,.datewheel,.shw.open,.br-sheet:not([hidden]),.br-scrim:not([hidden])');
            for (let i = 0; i < list.length; i++) {
                const o = list[i];
                const cs = getComputedStyle(o), r = o.getBoundingClientRect();
                if (r.width > 40 && r.height > 40 && cs.visibility !== 'hidden' && cs.opacity !== '0' && cs.display !== 'none') return true;
            }
        } catch (e) { }
        return false;
    }
    document.addEventListener('pointerdown', e => {
        if (e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) { down = null; return; }
        down = { x: e.clientX, y: e.clientY, t: Date.now(), el: e.target };
    }, true);
    document.addEventListener('pointercancel', () => { down = null; }, true);
    /* قرار واحد للتقليب، بينده من pointerup ومن click كمان — عشان الضغطة
       ما تسقطش لو المتصفح مبعتهاش pointerup (بيحصل على شاشات ضيّقة).
       الدبل حماية بـGAP: مفيش تقليبتين من نفس الضغطة. */
    function act(x, y, el) {
        if (blocked() || !inside(el, x, y)) return;
        try { const s = window.getSelection(); if (s && String(s).length > 1) return; } catch (err) { }
        const w = window.innerWidth;
        if (!w) return;
        let dir = 0;
        if (x < w * EDGE) dir = 1;
        else if (x > w * (1 - EDGE)) dir = -1;
        if (!dir) return;
        const now = Date.now();
        if (now - last < GAP) return;
        last = now;
        /* بعد ما الضغطة نفسها تخلص، عشان ما تنقلش الصفحة تحت الإيد */
        setTimeout(() => {
            if (opt.go(dir)) { try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) { } }
        }, 0);
    }
    document.addEventListener('pointerup', e => {
        const d = down; down = null;
        if (!d) return;
        if (Date.now() - d.t > LONG) return;                                   /* ضغطة طويلة = تحديد نص */
        if (Math.abs(e.clientX - d.x) > MOVED || Math.abs(e.clientY - d.y) > MOVED) return;  /* سحب = تمرير */
        act(d.x, d.y, d.el);
    }, true);
    document.addEventListener('click', e => {
        if (e.defaultPrevented || e.button) return;
        act(e.clientX, e.clientY, e.target);
    }, false);
    /* شبكة أمان للمس: بعض المتصفحات بتبعت pointercancel للضغطة الأولى
       بعد الرسم (وانت بتعمل scroll أو الشريط بيتحرك)، فمفيش pointerup.
       touchend بييجي في الحالة دي، وGAP بيمنع أي تقليب مزدوج. */
    let td = null;
    document.addEventListener('touchstart', e => {
        if (e.touches.length !== 1) { td = null; return; }
        const t = e.touches[0];
        td = { x: t.clientX, y: t.clientY, t: Date.now(), el: e.target };
    }, true);
    document.addEventListener('touchend', e => {
        const d = td; td = null;
        const t = e.changedTouches && e.changedTouches[0];
        if (!d || !t) return;
        if (Date.now() - d.t > LONG) return;
        if (Math.abs(t.clientX - d.x) > MOVED || Math.abs(t.clientY - d.y) > MOVED) return;
        act(d.x, d.y, d.el);
    }, true);
}

function leafIn() {
    /* التقليب كله في /shared/pageturn.js: لفة ٠→١٨٠° على صورة الشاشة كلها */
    LEAF_OUT = null;
    if (window.PageTurn) window.PageTurn.play(LEAF_DIR);
}


/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر ٢٠٢٦) */
(function () {
  var SEL = '.cd-b .v, #vlist .v, .apvs .v';
  function mark() {
    var els = document.querySelectorAll(SEL), i, j, el, r, rects, tops, n, t;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      
      if (el.hasAttribute('data-vlong')) el.removeAttribute('data-vlong');
      try {
        r = document.createRange(); r.selectNodeContents(el);
        rects = r.getClientRects(); tops = {}; n = 0;
        for (j = 0; j < rects.length; j++) {
          if (rects[j].height > 0 && rects[j].width > 0) { t = Math.round(rects[j].top); if (!tops[t]) { tops[t] = 1; n++; } }
        }
        if (n > 3) el.setAttribute('data-vlong', '');
      } catch (e) {}
    }
  }
  var timer;
  function later() { clearTimeout(timer); timer = setTimeout(mark, 80); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
  window.addEventListener('resize', later);
  window.addEventListener('hashchange', later);
  window.addEventListener('orientationchange', later);
  document.addEventListener('click', later, true);
  try { new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();


/* ---------- ٢٧ ديسمبر ٢٠٢٦: الرئيسية تبدأ من أولها بعد تحديث «حدث الآن» ----------
   «حدث الآن» بينادي location.reload() بعد ما يخلّص، وكروم بعد الريلود بيسيب الصفحة
   على إزاحة صغيرة (~٣٦px) بدل أولها — فالزرار «حدث الآن» يبان إنه اتحرك ٣٦px
   والبند اللي فوقه يتقصّ. صفحات الإصحاح ليها منطق استرجاع موضعها الخاص، فالحارس
   ده للرئيسية ومسارات البحث/العهد بس. */
(function () {
  function needsTop() {
    var h = String(location.hash || '').replace(/^#\/?/, '');
    if (!h) return true;                                  /* الرئيسية */
    if (/^b\//.test(h)) return false;                      /* إصحاح: ليه استرجاع موضعه */
    if (/^s\//.test(h) || /^t\//.test(h) || /^aq/.test(h)) return false;
    return true;
  }
  var touched = false;
  ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (ev) {
    try { window.addEventListener(ev, function () { touched = true; }, { passive: true, once: true }); } catch (e) { }
  });
  function atTop() {
    try {
      if (touched || !needsTop()) return;          /* المستخدم بدأ يتفاعل — ما نزحّمش عليه */
      if (window.scrollY && Math.abs(window.scrollY) < 400) window.scrollTo(0, 0);
    } catch (e) { }
  }
  function arm() {
    atTop();
    try { requestAnimationFrame(atTop); } catch (e) { }
    setTimeout(atTop, 150);
    setTimeout(atTop, 450);
  }
  if (document.readyState === 'complete') arm();
  else window.addEventListener('load', arm);
})();
