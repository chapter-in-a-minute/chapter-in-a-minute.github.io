#!/usr/bin/env python3
"""apply-batch.py — يحطّ إصحاحًا كاملًا وصل من الباني على مصدر التطبيق.

شكل الملف الوارد (إصحاح كامل):
  book_id · book · book_index · chapter · chapter_title · verses · order · bg · bsrc
  p[{a,b,t}] · tafseer

الاستخدام:
  python3 tools/apply-batch.py --root <worktree> --file <chapter.json> --dry-run
  python3 tools/apply-batch.py --root <worktree> --file <chapter.json>

القواعد:
- بيوقف بصوت عالي لو أي فحص فشل. مفيش تخمين ومفيش كتابة نص من عنده.
- بيرفض الإصحاح لو: السفر مش في books.json · رقم الإصحاح مش موجود · عدد الآيات
  مختلف عن books.json · فيه فجوة أو تراكب في تغطية النقاط · نقطة أقل/أكثر من
  الحد · كلمة أقل/أكثر من الحد · افتتاح مش تنصيص · التنصيص مش حرفي من الآيات.
- التعديل بيحصل على الإصحاح ده بس، والباقي مايتلمسش.
"""
import argparse
import json
import os
import re
import sys

# ===== الحدود (من مواصفة أبونا ١٦ ديسمبر ٢٠٢٦) =====
POINTS_MIN = 10        # ١٠ نقاط على الأقل (أكتر مسموح لو الإصحاح طويل)
MAX_SPAN = 9           # حد ٩ آيات للنقطة الواحدة
WORDS_MIN, WORDS_MAX = 20, 36       # ٢٠–٣٦ كلمة لنص النقطة (قرار أبونا ١٦ ديسمبر)
REQUIRED = ('book_id', 'chapter', 'p', 'bg')
# الافتتاح السردي (تعريف أبونا ١٦ ديسمبر ٢٠٢٦): النقطة تبدأ بكلمة من دول = مرفوضة
NARRATIVE = {'يعلن','يصف','يذكر','ثم','يقول','المزمور','اللازمة','يفتح','يبدأ','يختم',
             'يجيب','يعدد','يضيف','وينتقل','يشهد','يدعو','يطلب'}

AR = '٠١٢٣٤٥٦٧٨٩'
DIAC = re.compile(r'[\u064B-\u0652\u0670\u0640]')


def to_en(x):
    return ''.join(str(AR.index(c)) if c in AR else c for c in str(x))


def norm(t):
    """تطبيع للمقارنة الحرفية: تشكيل · همزات · ة/ه · ى/ي · مسافات · علامات"""
    t = DIAC.sub('', str(t))
    t = t.replace('ٱ', 'ا').replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا')
    t = t.replace('ة', 'ه').replace('ى', 'ي')
    t = re.sub(r'[«»"\'،؛:؟!.,()\[\]…\-–—]', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()


def words(t):
    return [w for w in norm(t).split() if w]


def num(x):
    """رقم من نص عربي/لاتيني — None لو مش رقم"""
    s = to_en(str(x)).strip()
    return int(s) if re.fullmatch(r'[0-9]+', s) else None


def die(msg):
    print('وقفت: ' + msg, file=sys.stderr)
    sys.exit(1)


BOOK_ALIAS = {'1co':'co1','2co':'co2','1th':'th1','2th':'th2','1ti':'ti1','2ti':'ti2',
              '1pe':'pe1','2pe':'pe2','1jn':'jn1','2jn':'jn2','3jn':'jn3','1sa':'sa1','2sa':'sa2',
              '1ki':'ki1','2ki':'ki2','1ch':'chr1','2ch':'chr2','1cor':'co1','2cor':'co2'}

def find_chapter(book, chv):
    """يلاقي الإصحاح في المصدر. بيفرّق بين الإصحاح العادي والإضافة اللي بمفتاح k (زي «3ب»)."""
    sv = str(chv).strip()
    if re.fullmatch(r'[0-9\u0660-\u0669]+', sv):
        n = num(sv)
        return next((c for c in book if num(c['n']) == n and not c.get('k')), None)
    key = sv.lower().replace('\u0628', 'b').replace('\u0623', 'a').replace('\u0627', 'a')
    for c in book:
        k = str(c.get('k') or '').lower()
        if k and (k == key or k.replace('b', '\u0628') == sv):
            return c
    return None


def check_chapter(root, d):
    """كل الفحوص. بترجع (errors, stats)."""
    errs = []
    for k in REQUIRED:
        if k not in d:
            errs.append('مفتاح ناقص: %s' % k)
    if errs:
        return errs, {}

    # السفر في books.json؟
    bp = os.path.join(root, 'chapter', 'books.json')
    if not os.path.exists(bp):
        return ['مفيش chapter/books.json في %s' % root], {}
    books = json.load(open(bp, encoding='utf-8'))['books']
    bid = str(d['book_id']).strip().lower()
    bid = BOOK_ALIAS.get(bid, bid)
    bk = next((b for b in books if str(b.get('id')).lower() == bid), None)
    if not bk:   # مطابقة بالاسم لو الكود مختلف
        names = {str(d.get(k) or '').strip() for k in ('book', 'book_index')}
        bk = next((b for b in books if str(b.get('name')).strip() in names), None)
    if not bk:
        return ['السفر %r مش في books.json (ولا %r/%r)' % (d['book_id'], d.get('book'), d.get('book_index'))], {}

    chn = num(d['chapter'])
    if chn is None:
        # إضافة بمفتاح (زي «3ب») — بتتحل من المصدر، وbooks.json بيحسبها على إصحاحها الأم
        srcp0 = os.path.join(root, 'chapter', 'data', bk['file'])
        try:
            sbook0 = json.load(open(srcp0, encoding='utf-8'))
            t0 = find_chapter(sbook0, d['chapter'])
            chn = num(t0['n']) if t0 else None
        except Exception:
            chn = None
        if chn is None:
            return errs + ['إصحاح مش معروف: %r' % d['chapter']], {}
    chent = next((c for c in bk['ch'] if num(c['n']) == chn), None)
    if not chent:
        return errs + ['الإصحاح %s مش في books.json للسفر %s' % (d['chapter'], d['book_id'])], {}

    # الآيات: ملف الباني بيسلّم العدد (int)، وممكن كمان قائمة {n,t}
    vv = d.get('verses')
    if isinstance(vv, int) or (isinstance(vv, str) and num(vv) is not None):
        nverses = num(vv)
        ns = list(range(1, nverses + 1)) if nverses else []
    else:
        verses = vv or []
        ns = [num(v.get('n')) for v in verses]
        if None in ns:
            errs.append('فيه آية رقمها مش رقم')
        elif ns != list(range(1, len(ns) + 1)):
            errs.append('أرقام الآيات مش متسلسلة من ١ لـ%d: %s…' % (len(ns), ns[:6]))
        nverses = len(ns)
        # عدد الآيات لازم يطابق قاعدة الآيات في المصدر (c في books.json = عدد النقاط، مش الآيات)
        srcp = os.path.join(root, 'chapter', 'data', bk['file'])
        if os.path.exists(srcp):
            try:
                sbook = json.load(open(srcp, encoding='utf-8'))
                sch = next((c for c in sbook if num(c.get('n')) == chn), None)
                if sch is not None and sch.get('v') and len(sch['v']) != len(ns):
                    errs.append('عدد الآيات %d، والمصدر عنده %d — قاعدة الآيات مختلفة' % (len(ns), len(sch['v'])))
            except Exception as e:
                errs.append('مش قادر أقرا المصدر %s (%s)' % (bk['file'], e))
        for v in (vv if isinstance(vv, list) else []):
            if not (v.get('t') or '').strip():
                errs.append('آية %s نصها فاضي' % v.get('n'))
                break

    # النقاط: العدد والتغطية والطول والافتتاح والتنصيص
    pts = d['p'] or []
    # ١٠ نقاط على الأقل، إلا لو الإصحاح قصير لدرجة إن حد ٣ نقاط للآية يمنعها
    _min_pts = min(POINTS_MIN, 3 * len(ns)) if ns else POINTS_MIN
    if len(pts) < _min_pts:
        errs.append('عدد النقاط %d أقل من %d' % (len(pts), _min_pts))
    spans = []
    for i, p in enumerate(pts, 1):
        a, b = num(p.get('a')), num(p.get('b'))
        t = (p.get('t') or '').strip()
        if a is None or b is None:
            errs.append('نقطة %d: a/b مش أرقام' % i)
            continue
        if a > b:
            errs.append('نقطة %d: البداية %d بعد النهاية %d' % (i, a, b))

        if ns and (a < 1 or b > len(ns)):
            errs.append('نقطة %d: المدى %d-%d برّه الآيات ١-%d' % (i, a, b, len(ns)))
        w = len(words(t))
        if not (WORDS_MIN <= w <= WORDS_MAX):
            errs.append('نقطة %d (%d-%d): %d كلمة، والحد %d-%d' % (i, a, b, w, WORDS_MIN, WORDS_MAX))
        first = norm(t).split()[0] if norm(t) else ''
        if first in NARRATIVE:
            errs.append('نقطة %d (%d-%d): افتتاح سردي — بتبدأ بـ«%s»' % (i, a, b, first))
        # التنصيص الحرفي: أي «…» أو "…" في النقطة لازم يكون موجود في آيات مداها
        qs = re.findall(r'«(.+?)»', t) + re.findall(r'"(.+?)"', t)
        if qs and isinstance(vv, list) and a <= b <= len(vv):
            hay = norm(' '.join((vv[k - 1].get('t') or '') for k in range(a, b + 1)))
            for q in qs:
                if len(norm(q).split()) >= 3 and norm(q) not in hay:
                    errs.append('نقطة %d (%d-%d): تنصيص مش حرفي من الآيات — «%s»' % (i, a, b, q[:40]))
        spans.append((a, b))

    # المدى لازم يقف عند عدد آيات المصدر نفسه — مش عند الرقم اللي في الملف
    srcp2 = os.path.join(root, 'chapter', 'data', bk['file'])
    if os.path.exists(srcp2) and spans:
        try:
            sb = json.load(open(srcp2, encoding='utf-8'))
            sch2 = find_chapter(sb, d['chapter'])
            nv2 = len(sch2.get('v') or []) if sch2 else 0
            if nv2 and max(b for _, b in spans) > nv2:
                errs.append('آخر نقطة بتوصل %d والمصدر عنده %d آية' % (max(b for _, b in spans), nv2))
        except Exception:
            pass

    # التغطية (قرار أبونا ١٦ ديسمبر): من ١ لآخر آية بلا فجوة · التراكب المسموح: a = b السابق فقط
    # · ممنوع تراكب أوسع · ممنوع آية في أكتر من ٣ نقاط
    spans.sort()
    if spans:
        if spans[0][0] != 1:
            errs.append('التغطية بتبدأ من %d مش من ١' % spans[0][0])
        prev = 0
        for a, b in spans:
            if a > prev + 1:
                errs.append('فجوة: من %d لـ%d' % (prev, a))
            elif a < prev:
                errs.append('تراكب أوسع من آية مشتركة عند الآية %d' % a)
            prev = max(prev, b)
        if ns and prev != len(ns):
            errs.append('التغطية بتخلص عند %d مش %d' % (prev, len(ns)))
        use = {}
        for a, b in spans:
            for v in range(a, b + 1):
                use[v] = use.get(v, 0) + 1
        heavy = [v for v, n in use.items() if n > 3]
        if heavy:
            errs.append('آيات داخلة في أكتر من ٣ نقاط: %s' % ', '.join(map(str, heavy[:5])))

    return errs, {'book': bk, 'chapter': chent, 'verses': len(ns), 'points': len(pts)}

    return errs, {}

    # السفر في books.json؟
    bp = os.path.join(root, 'chapter', 'books.json')
    if not os.path.exists(bp):
        return ['مفيش chapter/books.json في %s' % root], {}
    books = json.load(open(bp, encoding='utf-8'))['books']
    bid = str(d['book_id']).strip().lower()
    bk = next((b for b in books if str(b.get('id')).lower() == bid), None)
    if not bk:   # مطابقة بالاسم لو الكود مختلف
        names = {str(d.get(k) or '').strip() for k in ('book', 'book_index')}
        bk = next((b for b in books if str(b.get('name')).strip() in names), None)
    if not bk:
        return ['السفر %r مش في books.json (ولا %r/%r)' % (d['book_id'], d.get('book'), d.get('book_index'))], {}

    chn = num(d['chapter'])
    if chn is None:
        # إضافة بمفتاح (زي «3ب») — بتتحل من المصدر، وbooks.json بيحسبها على إصحاحها الأم
        srcp0 = os.path.join(root, 'chapter', 'data', bk['file'])
        try:
            sbook0 = json.load(open(srcp0, encoding='utf-8'))
            t0 = find_chapter(sbook0, d['chapter'])
            chn = num(t0['n']) if t0 else None
        except Exception:
            chn = None
        if chn is None:
            return errs + ['إصحاح مش معروف: %r' % d['chapter']], {}
    chent = next((c for c in bk['ch'] if num(c['n']) == chn), None)
    if not chent:
        return errs + ['الإصحاح %s مش في books.json للسفر %s' % (d['chapter'], d['book_id'])], {}

    # الآيات: ملف الباني بيسلّم العدد (int)، وممكن كمان قائمة {n,t}
    vv = d.get('verses')
    if isinstance(vv, int) or (isinstance(vv, str) and num(vv) is not None):
        nverses = num(vv)
        ns = list(range(1, nverses + 1)) if nverses else []
    else:
        verses = vv or []
        ns = [num(v.get('n')) for v in verses]
        if None in ns:
            errs.append('فيه آية رقمها مش رقم')
        elif ns != list(range(1, len(ns) + 1)):
            errs.append('أرقام الآيات مش متسلسلة من ١ لـ%d: %s…' % (len(ns), ns[:6]))
        nverses = len(ns)
        # عدد الآيات لازم يطابق قاعدة الآيات في المصدر (c في books.json = عدد النقاط، مش الآيات)
        srcp = os.path.join(root, 'chapter', 'data', bk['file'])
        if os.path.exists(srcp):
            try:
                sbook = json.load(open(srcp, encoding='utf-8'))
                sch = next((c for c in sbook if num(c.get('n')) == chn), None)
                if sch is not None and sch.get('v') and len(sch['v']) != len(ns):
                    errs.append('عدد الآيات %d، والمصدر عنده %d — قاعدة الآيات مختلفة' % (len(ns), len(sch['v'])))
            except Exception as e:
                errs.append('مش قادر أقرا المصدر %s (%s)' % (bk['file'], e))
        for v in (vv if isinstance(vv, list) else []):
            if not (v.get('t') or '').strip():
                errs.append('آية %s نصها فاضي' % v.get('n'))
                break

    # النقاط: العدد والتغطية والطول والافتتاح والتنصيص
    pts = d['p'] or []
    # ١٠ نقاط على الأقل، إلا لو الإصحاح قصير لدرجة إن حد ٣ نقاط للآية يمنعها
    _min_pts = min(POINTS_MIN, 3 * len(ns)) if ns else POINTS_MIN
    if len(pts) < _min_pts:
        errs.append('عدد النقاط %d أقل من %d' % (len(pts), _min_pts))
    spans = []
    for i, p in enumerate(pts, 1):
        a, b = num(p.get('a')), num(p.get('b'))
        t = (p.get('t') or '').strip()
        if a is None or b is None:
            errs.append('نقطة %d: a/b مش أرقام' % i)
            continue
        if a > b:
            errs.append('نقطة %d: البداية %d بعد النهاية %d' % (i, a, b))

        if ns and (a < 1 or b > len(ns)):
            errs.append('نقطة %d: المدى %d-%d برّه الآيات ١-%d' % (i, a, b, len(ns)))
        w = len(words(t))
        if not (WORDS_MIN <= w <= WORDS_MAX):
            errs.append('نقطة %d (%d-%d): %d كلمة، والحد %d-%d' % (i, a, b, w, WORDS_MIN, WORDS_MAX))
        first = norm(t).split()[0] if norm(t) else ''
        if first in NARRATIVE:
            errs.append('نقطة %d (%d-%d): افتتاح سردي — بتبدأ بـ«%s»' % (i, a, b, first))
        # التنصيص الحرفي: أي «…» أو "…" في النقطة لازم يكون موجود في آيات مداها
        qs = re.findall(r'«(.+?)»', t) + re.findall(r'"(.+?)"', t)
        if qs and isinstance(vv, list) and a <= b <= len(vv):
            hay = norm(' '.join((vv[k - 1].get('t') or '') for k in range(a, b + 1)))
            for q in qs:
                if len(norm(q).split()) >= 3 and norm(q) not in hay:
                    errs.append('نقطة %d (%d-%d): تنصيص مش حرفي من الآيات — «%s»' % (i, a, b, q[:40]))
        spans.append((a, b))

    # المدى لازم يقف عند عدد آيات المصدر نفسه — مش عند الرقم اللي في الملف
    srcp2 = os.path.join(root, 'chapter', 'data', bk['file'])
    if os.path.exists(srcp2) and spans:
        try:
            sb = json.load(open(srcp2, encoding='utf-8'))
            sch2 = find_chapter(sb, d['chapter'])
            nv2 = len(sch2.get('v') or []) if sch2 else 0
            if nv2 and max(b for _, b in spans) > nv2:
                errs.append('آخر نقطة بتوصل %d والمصدر عنده %d آية' % (max(b for _, b in spans), nv2))
        except Exception:
            pass

    # تغطية متصلة: من ١ لآخر آية بلا فجوة ولا تراكب
    spans.sort()
    if spans:
        if spans[0][0] != 1:
            errs.append('التغطية بتبدأ من %d مش من ١' % spans[0][0])
        prev = 0
        for a, b in spans:
            if a == prev:
                errs.append('تراكب/تكرار عند الآية %d' % a)
            elif a != prev + 1:
                errs.append('فجوة: من %d لـ%d' % (prev, a))
            prev = max(prev, b)
        if ns and prev != len(ns):
            errs.append('التغطية بتخلص عند %d مش %d' % (prev, len(ns)))

    return errs, {'book': bk, 'chapter': chent, 'verses': len(ns), 'points': len(pts)}


def apply_one(root, d, dry_run):
    """يطبّق إصحاحًا واحدًا. بيرجع True لو نجح."""
    errs, st = check_chapter(root, d)
    if errs:
        print('❌ الإصحاح مرفوض — %d مخالفة:' % len(errs))
        for e in errs:
            print('  - ' + e)
        return False
    bk = st['book']
    src = os.path.join(root, 'chapter', 'data', bk['file'])
    if not os.path.exists(src):
        print('وقفت: ملف المصدر مش موجود: %s' % src, file=sys.stderr)
        return False
    book = json.load(open(src, encoding='utf-8'))
    target = find_chapter(book, d['chapter'])
    if target is None:
        print('وقفت: الإصحاح %s مش موجود في المصدر %s' % (d['chapter'], bk['file']), file=sys.stderr)
        return False
    chn = num(target['n'])

    before = {'آيات': len(target.get('v') or []), 'نقاط': len(target.get('p') or target.get('pts') or []),
              'عنوان': target.get('t')}
    if isinstance(d.get('verses'), list):
        target['v'] = d['verses']
    if d.get('chapter_title') is not None:
        target['t'] = d['chapter_title']
    target['p'] = [{'a': num(x['a']), 'b': num(x['b']), 't': x['t'].strip()} for x in d['p']]
    for k in ('bg', 'order', 'bsrc', 'tafseer'):
        if d.get(k) is not None:
            target[k] = d[k]

    after = {'آيات': len(target.get('v') or []), 'نقاط': len(target.get('p') or []),
             'عنوان': target.get('t')}
    print('✅ %s %s — %s' % (bk['name'], d['chapter'], d.get('chapter_title') or ''))
    print('   قبل: آيات %(آيات)d · نقاط %(نقاط)d · عنوان %(عنوان)s' % before)
    print('   بعد: آيات %(آيات)d · نقاط %(نقاط)d · عنوان %(عنوان)s' % after)
    print('   النقاط: %s' % ' · '.join('%s-%s' % (x['a'], x['b']) for x in target['p']))

    if dry_run:
        return True
    json.dump(book, open(src, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('   اتكتب: %s' % src)
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', required=True, help='جذر الشجرة (worktree من origin/main)')
    ap.add_argument('--file', required=True, help='ملف إصحاح واحد أو ملف مجمّع (مصفوفة إصحاحات)')
    ap.add_argument('--dry-run', action='store_true', help='يفحص ويطبع، ومش بيكتب')
    a = ap.parse_args()

    d = json.load(open(a.file, encoding='utf-8'))
    # البناة بيسلّموا ساعات إصحاح واحد، وساعات ملف مجمّع لكل سفر (مصفوفة)
    items = d if isinstance(d, list) else [d]
    if isinstance(d, dict) and isinstance(d.get('chapters'), list):
        items = d['chapters']
    print('الملف: %s · %d إصحاح' % (os.path.basename(a.file), len(items)))

    ok = 0
    for it in items:
        if not isinstance(it, dict):
            print('❌ عنصر مش كائن: %r' % type(it).__name__)
            continue
        if apply_one(a.root, it, a.dry_run):
            ok += 1
        else:
            print('   ↑ وقفت على %s %s' % (it.get('book_id'), it.get('chapter')))

    print('— النتيجة: %d من %d عدّوا' % (ok, len(items)))
    if a.dry_run:
        print('dry-run خلص — مفيش كتابة.')
    else:
        print('الخطوة اللي بعدها: python3 tools/split_chapters.py ثم node tools/stamp.mjs --dir . ثم node tools/gate.mjs --dir .')
    if ok != len(items):
        sys.exit(1)


if __name__ == '__main__':
    main()
