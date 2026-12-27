/* refsearch.js — بحث مراجع الكتاب المقدس في بيت أبويا (المرحلة الثالثة · H3)
   بيفهم: «يوحنا 3» · «يوحنا ٣» · «يو ٣:١٦» · «التكوين ١» · «تكوين 1» · «١ يوحنا ٤».
   القواعد: التطبيع للبحث فقط (النص المعروض والآيات ما يتغيّرش)، وأطول اسم سفر مطابق
   بيفوز قبل قراءة رقم الإصحاح، والتحقق من الإصحاح والآية على بيانات books.json المحمّلة. */
(function (root) {
  'use strict';

  /* ---------- التطبيع للبحث فقط ---------- */
  function N(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0640]/g, '')                       // تطويل
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')     // تشكيل
      .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, '\u0627') // أ إ آ ٱ → ا
      .replace(/[\u0649\u06CC]/g, '\u064A')            // ى / ی → ي
      .replace(/[\u0629]/g, '\u0647')                  // ة → ه
      .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660)) // ٠-٩
      .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0)) // ۰-۹
      .replace(/[\u200e\u200f\u061c]/g, '')
      .replace(/[\u060C\u061B]/g, ' ')                 // ، ؛ → مسافة
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  /* ---------- أسماء وألقاب الأسفار ---------- */
  const ALIASES = {
    gen: ['تكوين', 'التكوين', 'تك'],
    exo: ['خروج', 'الخروج', 'خر'],
    lev: ['لاويين', 'اللاويين', 'لا'],
    num: ['عدد', 'العدد', 'عد'],
    de: ['تثنية', 'التثنية', 'تث'],
    jo: ['يشوع', 'يش'],
    jdg: ['قضاة', 'القضاة', 'قض'],
    rut: ['راعوث', 'را'],
    sa1: ['صموئيل الأول', 'صموئيل الاول', 'صموئيل', '1 صموئيل', 'اول صموئيل', 'صموئيل الاولى', '1صم'],
    sa2: ['صموئيل الثاني', '2 صموئيل', 'ثاني صموئيل', 'صموئيل الثانية'],
    ki1: ['ملوك الأول', 'ملوك الاول', 'ملوك', '1 ملوك', 'اول ملوك'],
    ki2: ['ملوك الثاني', '2 ملوك', 'ثاني ملوك'],
    chr1: ['أخبار الأيام الأول', 'اخبار الايام الاول', 'أخبار', 'اخبار', '1 أخبار', '1 اخبار'],
    chr2: ['أخبار الأيام الثاني', 'اخبار الايام الثاني', '2 أخبار', '2 اخبار'],
    ezr: ['عزرا', 'عز'],
    neh: ['نحميا', 'نح'],
    tob: ['طوبيا', 'طو'],
    jdt: ['يهوديت', 'يهود'],
    est: ['أستير', 'استير', 'أس'],
    job: ['أيوب', 'ايوب', 'أيو'],
    psa: ['مزامير', 'المزامير', 'مزمور', 'مز'],
    pro: ['أمثال', 'الامثال', 'أم'],
    ecc: ['جامعة', 'الجامعة', 'جا'],
    sng: ['نشيد الأناشيد', 'نشيد الاناشيد', 'نشيد', 'نش'],
    wisdom: ['الحكمة', 'حكمة', 'حك'],
    sir: ['يشوع بن سيراخ', 'سيراخ', 'سي'],
    isa: ['أشعياء', 'إشعياء', 'اشعياء', 'أش'],
    jer: ['إرميا', 'ارميا', 'إر'],
    lam: ['مراثي إرميا', 'مراثي ارميا', 'مراثي', 'مرا'],
    bar: ['باروخ', 'با'],
    ezk: ['حزقيال', 'حز'],
    dan: ['دانيال', 'دا'],
    hos: ['هوشع', 'هو'],
    jol: ['يوئيل', 'يؤ'],
    amo: ['عاموس', 'عا'],
    oba: ['عوبديا', 'عو'],
    jon: ['يونان', 'يون'],
    mic: ['ميخا', 'مي'],
    nah: ['ناحوم', 'نا'],
    hab: ['حبقوق', 'حب'],
    zep: ['صفنيا', 'صف'],
    hag: ['حجاي', 'حج'],
    zec: ['زكريا', 'زك'],
    mal: ['ملاخي', 'ملا'],
    mac1: ['مكابيين الأول', 'مكابيين الاول', 'مكابيين', '1 مكابيين'],
    mac2: ['مكابيين الثاني', '2 مكابيين'],
    mat: ['متى', 'إنجيل متى', 'انجيل متى', 'مت'],
    mar: ['مرقس', 'إنجيل مرقس', 'انجيل مرقس', 'مر'],
    luk: ['لوقا', 'إنجيل لوقا', 'انجيل لوقا', 'لو'],
    joh: ['يوحنا', 'إنجيل يوحنا', 'انجيل يوحنا', 'يو'],
    act: ['أعمال الرسل', 'اعمال الرسل', 'أعمال', 'اعمال', 'أع'],
    rom: ['رومية', 'الرومية', 'رو'],
    co1: ['كورنثوس الأولى', 'كورنثوس الاولى', 'كورنثوس الاولي', 'كورنثوس', '1 كورنثوس', 'اولى كورنثوس'],
    co2: ['كورنثوس الثانية', '2 كورنثوس', 'ثانية كورنثوس'],
    gal: ['غلاطية', 'الغلاطية', 'غل'],
    eph: ['أفسس', 'افسس', 'أف'],
    php: ['فيلبي', 'في'],
    col: ['كولوسي', 'كو'],
    th1: ['تسالونيكي الأولى', 'تسالونيكي الاولى', 'تسالونيكي', '1 تسالونيكي'],
    th2: ['تسالونيكي الثانية', '2 تسالونيكي'],
    ti1: ['تيموثاوس الأولى', 'تيموثاوس الاولى', 'تيموثاوس', '1 تيموثاوس'],
    ti2: ['تيموثاوس الثانية', '2 تيموثاوس'],
    tit: ['تيطس', 'طي'],
    phm: ['فليمون', 'فل'],
    heb: ['عبرانيين', 'العبرانيين', 'عب'],
    jas: ['يعقوب', 'رسالة يعقوب', 'يع'],
    pe1: ['بطرس الأولى', 'بطرس الاولى', 'بطرس', '1 بطرس'],
    pe2: ['بطرس الثانية', '2 بطرس'],
    jn1: ['يوحنا الأولى', 'يوحنا الاولى', 'يوحنا الاولي', '1 يوحنا', 'اولى يوحنا'],
    jn2: ['يوحنا الثانية', '2 يوحنا', 'ثانية يوحنا'],
    jn3: ['يوحنا الثالثة', '3 يوحنا', 'ثالثة يوحنا'],
    jud: ['يهوذا', 'رسالة يهوذا', 'يه'],
    rev: ['رؤيا يوحنا اللاهوتي', 'رؤيا يوحنا', 'رؤيا', 'رؤ']
  };

  /* الأسماء اللي بترجع لأكتر من سفر: بنعرض الأساسي وبنسمّي الباقي */
  const FAMILIES = {
    joh: ['joh', 'jn1', 'jn2', 'jn3'],
    jn1: ['jn1', 'jn2', 'jn3'],
    sa1: ['sa1', 'sa2'],
    ki1: ['ki1', 'ki2'],
    chr1: ['chr1', 'chr2'],
    co1: ['co1', 'co2'],
    th1: ['th1', 'th2'],
    ti1: ['ti1', 'ti2'],
    pe1: ['pe1', 'pe2'],
    mac1: ['mac1', 'mac2']
  };

  let INDEX = null;      // [{id, alias, name, book}]
  let BOOKS = [];

  function build(books) {
    BOOKS = books || [];
    const byId = {};
    BOOKS.forEach(b => { byId[b.id] = b; });
    const idx = [];
    BOOKS.forEach(b => {
      const seen = {};
      const add = raw => {
        const a = N(raw);
        if (!a || seen[a]) return;
        seen[a] = 1;
        idx.push({ id: b.id, alias: a, name: b.name, book: b });
      };
      /* من الاسم الرسمي: نشيل البادئات المتكررة */
      const nm = String(b.name || '');
      add(nm);
      add(nm.replace(/^سفر\s+/, ''));
      add(nm.replace(/^إنجيل\s+/, ''));
      add(nm.replace(/^انجيل\s+/, ''));
      add(nm.replace(/^رسالة بولس الرسول إلى أهل\s+/, ''));
      add(nm.replace(/^رسالة بولس الرسول الى اهل\s+/, ''));
      add(nm.replace(/^الرسالة إلى أهل\s+/, ''));
      add(nm.replace(/^الرسالة الى اهل\s+/, ''));
      add(nm.replace(/^رسالة\s+/, ''));
      add(nm.replace(/^رؤيا يوحنا اللاهوتي$/, 'رؤيا'));
      add(nm.replace(/^أعمال الرسل$/, 'أعمال'));
      (ALIASES[b.id] || []).forEach(add);
    });
    idx.sort((x, y) => y.alias.length - x.alias.length);
    INDEX = idx;
    return idx;
  }

  /* ---------- فكّ المرجع ---------- */
  const NUM = '(\\d{1,3})';
  function parseTail(tail) {
    const t = String(tail).replace(/\s*([:\u060C,;\u061B.])\s*/g, '$1').trim();
    if (!t) return { chapter: null, verse: null };
    let m = t.match(new RegExp('^' + NUM + '(?:[:\\u060C,;.]' + NUM + ')?(?:\\s*[-\u2013\u2014]\\s*(\\d{1,3}))?$'));
    if (!m) {
      m = t.match(new RegExp('^' + NUM + '$'));
      if (!m) return { bad: true };
    }
    return { chapter: +m[1], verse: m[2] ? +m[2] : null, to: m[3] ? +m[3] : null };
  }

  function chapterEntry(book, n) {
    if (!book || !Array.isArray(book.ch)) return null;
    return book.ch.find(c => String(c.k || c.n) === String(n)) || null;
  }
  function chapterMax(book) {
    let mx = 0;
    (book.ch || []).forEach(c => { const v = +String(c.k || c.n).replace(/\D+$/, ''); if (v > mx) mx = v; });
    return mx;
  }
  function chapterMin(book) {
    let mn = Infinity;
    (book.ch || []).forEach(c => { const v = +String(c.k || c.n).replace(/\D+$/, ''); if (v < mn) mn = v; });
    return mn === Infinity ? 0 : mn;
  }

  /* ---------- الاستعلام ---------- */
  /* بيرجّع: {kind:'ref'|'book'|'prefix'|'none', book, chapter, verse, entry, error, books:[]} */
  function lookup(query, books) {
    if (!INDEX) build(books);
    const raw = String(query == null ? '' : query);
    const qn = N(raw);
    if (!qn) return { kind: 'none', qn: qn, raw: raw };
    if (!/\d/.test(qn) && !/[\u0621-\u064A]/.test(qn)) return { kind: 'none', qn: qn, raw: raw };

    /* أطول اسم سفر في أول النص */
    let bestLen = 0, bestHits = [];
    for (let i = 0; i < INDEX.length; i++) {
      const e = INDEX[i];
      if (qn.length < e.alias.length) continue;
      if (qn.slice(0, e.alias.length) !== e.alias) continue;
      const after = qn.slice(e.alias.length);
      if (after && !/^[\s\d:.\u060C,;\u061B-]/.test(after)) continue;   // لازم يفصل بينهم فراغ أو رقم
      if (e.alias.length > bestLen) { bestLen = e.alias.length; bestHits = [e]; }
      else if (e.alias.length === bestLen) bestHits.push(e);
    }
    if (bestLen) {
      const hits = bestHits;
      const tail = qn.slice(bestLen).trim();
      const parsed = parseTail(tail);
      const books2 = hits.map(h => h.book);
      const exactBook = hits.find(h => h.alias === qn && h.book);
      if (exactBook) {
        return { kind: 'book', qn: qn, raw: raw, books: familyOf(exactBook), book: exactBook.book, exact: true };
      }
      if (parsed.bad) {
        return { kind: 'badref', qn: qn, raw: raw, books: books2, book: books2[0] };
      }
      if (!parsed.chapter) {
        return { kind: 'book', qn: qn, raw: raw, books: books2, book: books2[0] };
      }
      /* سفر + إصحاح: التحقق على البيانات المحمّلة */
      const book = books2[0];
      if (!book || !book.ch || !book.ch.length) {
        return { kind: 'unavailable', qn: qn, raw: raw, book: book };
      }
      const entry = chapterEntry(book, parsed.chapter);
      if (!entry) {
        return {
          kind: 'range', qn: qn, raw: raw, book: book, chapter: parsed.chapter,
          min: chapterMin(book), max: chapterMax(book), books: books2
        };
      }
      const maxV = +entry.c || 0;
      if (parsed.verse && maxV && parsed.verse > maxV) {
        return {
          kind: 'verseRange', qn: qn, raw: raw, book: book, chapter: parsed.chapter,
          verse: parsed.verse, maxVerse: maxV, entry: entry
        };
      }
      return {
        kind: 'ref', qn: qn, raw: raw, book: book, chapter: parsed.chapter,
        verse: parsed.verse, to: parsed.to, entry: entry, books: books2
      };
    }

    /* مفيش اسم سفر: نص عادي (عناوين إصحاحات/شخصيات) */
    return { kind: 'text', qn: qn, raw: raw };
  }

  function familyOf(hit) {
    const fam = FAMILIES[hit.id];
    if (!fam) return [hit.book];
    return fam.map(id => BOOKS.find(b => b.id === id)).filter(Boolean);
  }

  /* ---------- بناء المسار: نفس باني مسار تطبيق إصحاح ---------- */
  function chapterKey(entry) { return entry ? String(entry.k || entry.n) : ''; }
  function href(book, entry) {
    return '/chapter/#/b/' + book.id + '/' + chapterKey(entry);
  }
  /* الآية مالهاش مسار عام في إصحاح: بنسيبها معلّقة في مساحة الجلسة
     وتطبيق إصحاح بيلاقطها بعد الرسم ويظللها ويوصلها. */
  const PENDING = 'hub3-pending-verse.v1';
  function setPendingVerse(book, entry, verse) {
    try {
      sessionStorage.setItem(PENDING, JSON.stringify({
        b: book.id, ch: chapterKey(entry), v: String(verse), t: Date.now()
      }));
    } catch (e) { }
  }

  const api = {
    N: N, build: build, lookup: lookup, href: href,
    chapterEntry: chapterEntry, chapterKey: chapterKey, setPendingVerse: setPendingVerse,
    chapterMax: chapterMax, chapterMin: chapterMin, PENDING: PENDING
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RefSearch = api;
})(typeof self !== 'undefined' ? self : this);
