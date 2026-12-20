#!/usr/bin/env python3
"""يبني data/verse-links.json لكل الأسفار من حزم apch (شبهات + عقائد).

الشكل: {build, books:{bookId:{chapter:{verse:[{t:'def'|'aq', id, b, ti, i}]}}}}
- t='def' شبهة، t='aq' عقيدة.
- i = ترتيب البند جوه قايمة الإصحاح بعد فلترة المحتوى الموقوف (نفس ترتيب العرض في التاب).
- كل بند بيتحط تحت كل آية في مرجعه؛ لو المرجع مدى بيتوسّع. البند اللي مالوش مرجع آية ما بيتحطّش تحت آية.
"""
import gzip, json, re, sys, os, collections

B = sys.argv[1] if len(sys.argv) > 1 else 'chapter/data/bundle'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'chapter/data/verse-links.json'
BOOKS = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(B))), 'books.json')))['books']
BOOK_CH = {b['id']: len(b['ch']) for b in BOOKS}

AR = '٠١٢٣٤٥٦٧٨٩'
def norm(s):
    for i, c in enumerate(AR):
        s = s.replace(c, str(i))
    return s

ALIAS = {
    'مز': 'psa', 'حز': 'ezk', 'مت': 'mat', 'إش': 'isa', 'أش': 'isa', 'إر': 'jer', 'أر': 'jer',
    'تك': 'gen', 'تكوين': 'gen', 'أم': 'pro', 'سي': 'sir', 'خر': 'exo', 'خروج': 'exo',
    '1 مك': 'mac1', '2 مك': 'mac2', 'لو': 'luk', 'رو': 'rom', 'عد': 'num', 'عدد': 'num',
    'تث': 'de', 'تثنية': 'de', 'هو': 'hos', 'هوشع': 'hos', 'يو': 'joh', 'زك': 'zec', 'زكريا': 'zec',
    'يهو': 'jdt', 'يهوذا': 'jud', 'عب': 'heb', 'أي': 'job', 'أيوب': 'job', 'لا': 'lev', 'لاويين': 'lev',
    'دا': 'dan', 'جا': 'ecc', 'حك': 'wisdom', 'حكمة': 'wisdom',
    '1 مل': 'ki1', '1مل': 'ki1', '2 مل': 'ki2', '2مل': 'ki2',
    '1 كو': 'co1', '1كو': 'co1', 'كو': 'col', '2 كو': 'co2', '2كو': 'co2',
    '1 صم': 'sa1', '1صم': 'sa1', '2 صم': 'sa2', '2صم': 'sa2',
    '1أخبار': 'chr1', '1 أخ': 'chr1', '2أخبار': 'chr2', '2 أخ': 'chr2',
    'أع': 'act', 'أعمال': 'act', 'عا': 'amo', 'عاموس': 'amo', 'مر': 'mar', 'مرا': 'lam',
    'با': 'bar', 'مي': 'mic', 'ميخا': 'mic', 'أف': 'eph', 'أفسس': 'eph', 'أس': 'est',
    'يش': 'jo', 'يشوع': 'jo', 'قض': 'jdg', 'قضاة': 'jdg', 'يع': 'jas',
    '1 تي': 'ti1', '1تي': 'ti1', 'تي': 'tit', '2 تي': 'ti2', '2تي': 'ti2', 'تيطس': 'tit',
    'نش': 'sng', 'غل': 'gal', 'غلاطية': 'gal', '1 تس': 'th1', '1تس': 'th1', '2 تس': 'th2', '2تس': 'th2',
    'عز': 'ezr', 'ملا': 'mal', 'ملاخي': 'mal', 'نح': 'neh', 'نا': 'nah', 'ناحوم': 'nah', 'يوئ': 'jol',
    'في': 'php', 'فيلبي': 'php', 'رؤ': 'rev', '1 بط': 'pe1', '2 بط': 'pe2', 'صف': 'zep', 'صفنيا': 'zep',
    'طو': 'tob', 'يون': 'jon', 'يونان': 'jon', 'حب': 'hab', 'حبقوق': 'hab', 'عو': 'oba',
    '1 يو': 'jn1', 'حج': 'hag', 'حجي': 'hag', 'را': 'rut', 'فل': 'phm',
}
# نفس فلتر العرض في app.js (AP_HIDDEN)
HIDDEN = [re.compile(p) for p in (r'^المسوح والمسيح$', r'^ان اليهودية انتشرت بالرعب$', r'^إن اليهودية انتشرت بالرعب$')]
def visible(lst):
    return [x for x in (lst or []) if not any(h.search(str(x.get('title', '')).strip()) for h in HIDDEN)]

REF = re.compile(r'^(.+?)\s*(\d+)\s*[:：]\s*(.+)$')
PART = re.compile(r'(\d+)\s*(?:[-–—]\s*(\d+))?')

def verses_of(ref):
    r = norm(str(ref or '').strip())
    m = REF.match(r)
    if not m:
        return None
    bid = ALIAS.get(m.group(1).strip())
    if not bid:
        return None
    ch = int(m.group(2))
    if not (1 <= ch <= BOOK_CH.get(bid, 0)):
        return None
    out = []
    for part in re.split(r'[،,;؛]', m.group(3)):
        pm = PART.search(part)
        if not pm:
            continue
        a = int(pm.group(1)); b = int(pm.group(2) or a)
        if b < a or b - a > 200:
            continue
        out.extend(range(a, b + 1))
    return (bid, ch, out)

links = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(list)))
stats = collections.Counter()
seen = set()

def add(bid, ch, vn, item):
    key = (bid, ch, vn, item['t'], item['id'])
    if key in seen:
        return
    seen.add(key)
    links[bid][ch][vn].append(item)

for n in (1, 2, 3, 4, 5, 6, 7):
    p = os.path.join(B, 'apch-%d.json.gz' % n)
    if not os.path.exists(p):
        continue
    d = json.loads(gzip.open(p, 'rt', encoding='utf-8').read())
    for bid, bv in d.items():
        for ck, ch in bv.items():
            cn = int(re.sub(r'\D', '', ck) or 0)
            if not cn:
                continue
            for kind, t in (('objections', 'def'), ('doctrines', 'aq')):
                lst = visible(ch.get(kind))
                for i, o in enumerate(lst):
                    stats[t + '_total'] += 1
                    refs = [v for v in (o.get('verses') or []) if str(v.get('ref', '')).strip()]
                    placed = 0
                    for v in refs:
                        got = verses_of(v.get('ref'))
                        if not got:
                            stats[t + '_ref_unparsed'] += 1
                            continue
                        tb, tch, vns = got
                        for vn in vns:
                            add(tb, tch, str(vn), {'t': t, 'id': str(o.get('id') or (t + '-' + bid + '-' + str(cn) + '-' + str(i))), 'b': bid, 'ob': bid, 'oc': cn, 'ti': str(o.get('title') or '')[:160], 'i': i})
                            placed += 1
                    if placed:
                        stats[t + '_linked'] += 1
                    else:
                        stats[t + '_tab_only'] += 1


# ---------- الخلفيات (bg): كلمات يونانية/عبرانية وأماكن مرتبطة بآيات ----------
def verses_only(s):
    s = norm(str(s or '').strip())
    out = []
    for part in re.split(r'[،,;؛]', s):
        pm = PART.search(part)
        if not pm:
            continue
        a = int(pm.group(1)); b = int(pm.group(2) or a)
        if b < a or b - a > 200:
            continue
        out.extend(range(a, b + 1))
    return out

for f in sorted(__import__('glob').glob(os.path.join(B, 'bg-*.json.gz'))):
    d = json.loads(gzip.open(f, 'rt', encoding='utf-8').read())
    for bid, arr in d.items():
        counters = collections.Counter()
        for e in arr:
            cn = int(e.get('n') or 0)
            if not cn:
                continue
            for kind in ('greek', 'hebrew', 'geography'):
                for w in (e.get(kind) or []):
                    counters[(cn, kind)] += 1
                    idx = counters[(cn, kind)]
                    stats['bg_total'] += 1
                    vns = verses_only(w.get('verses'))
                    if not vns:
                        stats['bg_tab_only'] += 1
                        continue
                    label = w.get('word') or w.get('place') or ''
                    tr = w.get('translit') or ''
                    ti = (label + (' · ' + tr if tr else ''))[:160]
                    item = {'t': 'bg', 'id': 'bg:%s:%d:%s:%d' % (bid, cn, kind, idx), 'b': bid, 'ob': bid, 'oc': cn, 'ti': ti, 'i': idx}
                    for vn in vns:
                        add(bid, cn, str(vn), item)
                    stats['bg_linked'] += 1

# دمج روابط رسائل يوحنا الحالية (الخلفيات bg) — ما تتلمسش
old_p = 'chapter/data/verse-links-john.json'
if os.path.exists(old_p):
    old = json.load(open(old_p))
    for bid, chs in (old.get('books') or {}).items():
        for cn, vs in chs.items():
            for vn, items in vs.items():
                for it in items:
                    add(bid, int(cn), str(vn), it)
                    stats['john_merged'] += 1

books_out = {}
for bid, chs in links.items():
    books_out[bid] = {}
    for cn, vs in chs.items():
        books_out[bid][str(cn)] = {str(vn): items for vn, items in vs.items()}
# ملف لكل سفر على حدة (تحميل خفيف على الطلب) + ملف كامل للمراجعة
build = 'vl-' + str(stats['def_linked'] + stats['aq_linked'] + stats['bg_linked'])
os.makedirs(OUT, exist_ok=True)
total = 0
for bid, chs in books_out.items():
    doc = {'build': build, 'book': bid, 'chapters': chs}
    fp = os.path.join(OUT, bid + '.json')
    json.dump(doc, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    total += os.path.getsize(fp)
print('per-book files', len(books_out), 'total bytes', total)
chap = sum(len(c) for c in books_out.values())
pairs = sum(len(v) for c in books_out.values() for v in c.values())
items = sum(len(x) for c in books_out.values() for v in c.values() for x in v.values())
print('books', len(books_out), 'chapters_with_chips', chap, 'verse_entries', pairs, 'items', items)
print('def total %(def_total)d linked %(def_linked)d tab_only %(def_tab_only)d ref_unparsed %(def_ref_unparsed)d' % stats)
print('aq  total %(aq_total)d linked %(aq_linked)d tab_only %(aq_tab_only)d ref_unparsed %(aq_ref_unparsed)d' % stats)
print('bg  total %(bg_total)d linked %(bg_linked)d tab_only %(bg_tab_only)d' % stats)
print('john_merged', stats['john_merged'], 'bytes', os.path.getsize(OUT))
