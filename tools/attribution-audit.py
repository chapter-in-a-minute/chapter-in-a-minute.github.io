#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
takla_attribution_audit.py — فحص نسب الاقتباسات لأبيه الصحيح في صفحات تفاسير القمص تادرس يعقوب ملطي.

المشكلة: صفحات الموقع (st-takla.org وكذا coptic-treasures.com) بتحتوي على أقسام منقولة عن آباء تانيين.
كل قسم بيبدأ بسطر عنوان لوحده فيه اسم الأب («القديس يوحنا الذهبي الفم» · «العلامة أوريجينوس» · «الأب قيصريوس أسقف آرل» …).
القاعدة: أي جملة بعد سطر اسم أب بتتحسب له لحد أول عنوان ملطي واضح (سطر يبدأ بـ '#' أو عنوان قسم مرقّم).
لو مفيش عنوان واضح بعد الاسم، الجملة **مرفوضة** — متسندهاش لملطي.

الاستخدام:
  python3 takla_attribution_audit.py --pages pages.json --tafseer book.json
  python3 takla_attribution_audit.py --pages pages.json --tafseer book.json --json
  python3 takla_attribution_audit.py --pages pages.json --tafseer book.json --gap 400

شكل pages.json (أي من الأشكال دي):
  {"1": "نص الصفحة…", "2": "…"}                                  أو
  [{"text": "نص الصفحة…", "url": "…"}, …]                        أو
  {"1": {"text": "…", "url": "…"}, …}

شكل book.json: list فيه عناصر فيها "chapter" (أو "n") و"tafseer": [{"text": "…"}, …].

المخرجات: جدول بكل اقتباس مشبوه + عدّاد + كود خروج 1 لو فيه مشاكل (مناسب للـCI).
"""
import argparse, json, re, sys

FATHERS = ['جيروم','چيروم','أغسطينوس','اوريجينوس','أوريجينوس','أوريجانوس','باسيليوس','كيرلس','غريغوريوس',
 'أمبروسيوس','امبروسيوس','أفرآم','أفرام','أفراهاط','أفراهات','السروجي','إسحق','اسحق','أثناسيوس','اثناسيوس',
 'ديديموس','ترتليان','كبريانوس','مقاريوس','أنطونيوس','انطونيوس','هيلاري','قيصريوس','إكليمنضس','اكليمنضس',
 'إيرينيؤس','ايرنياؤس','هيبوليتس','يوستين','ثيؤدورت','بفنوتيوس','دوروثيؤس','أوغريس','بيامون','أغاثون',
 'فيلوكسينوس','الدرجي','الدمشقي','فولجنتيوس','أنسيمُس','بولينوس','هيسيخيوس','هيبريشيوس','زوسيما',
 'أغناطيوس','إسطفانوس','الذهبي','الروماني','السكندري','الأورشليمي','الرسولي','الضرير','الثيوفورس','الطيبي',
 'الطوباوي','العلامة','القديس','القدّيس','القدِّيس','البابا','الأنبا','أنبا','مار ','ثيؤدورس','باخوميوس',
 'موسى الأسود','إشعياء','فيلجينتوس','ميثوديوس','أنثيموس','مارتيريوس']
NAME_RE = re.compile('|'.join(map(re.escape, FATHERS)))
HEAD_RE = re.compile(r'^(?:القد|العلامة|الطوباوي|الأب|الأنبا|البابا|مار|أنبا|يوحنا الذهبي|ثيؤدورت|ثيؤدورس|العامة|مارتيريوس)')
NUM_HEAD_RE = re.compile(r'^\(?\d+[.)\-]')

def load_pages(path):
    raw = json.load(open(path, encoding='utf-8'))
    pages = {}
    if isinstance(raw, dict):
        for k, v in raw.items():
            if isinstance(v, str):
                pages[int(k)] = v
            elif isinstance(v, dict):
                pages[int(k)] = v.get('text') or ''
    elif isinstance(raw, list):
        for i, v in enumerate(raw, 1):
            if isinstance(v, str):
                pages[i] = v
            elif isinstance(v, dict):
                pages[i] = v.get('text') or ''
    return pages

def headings(raw):
    """[(offset, owner)] — owner=None معناه قسم ملطي، وإلا اسم الأب."""
    out, pos = [], 0
    for line in raw.split('\n'):
        ls = line.strip()
        wl = ls.split()
        if ls:
            if ls.startswith('#'):
                out.append((pos, None))
            elif len(wl) <= 9 and HEAD_RE.match(ls):
                out.append((pos, ls))
            elif len(wl) <= 12 and NUM_HEAD_RE.match(ls):
                out.append((pos, None))
        pos += len(line) + 1
    return out

def locate(raw, text):
    """يرجع offset أول تطابق للاقتباس في الصفحة (بيتسامح مع أي مسافات/سطور جديدة)، أو -1."""
    pat = r'\s+'.join(re.escape(w) for w in text.split())
    m = re.search(pat, raw)
    return m.start() if m else -1

def audit(pages, book, gap=None):
    rows = []
    for ch in book:
        n = ch.get('chapter') or ch.get('n')
        raw = pages.get(int(n))
        if raw is None:
            rows.append({'chapter': n, 'problem': 'page_missing'})
            continue
        H = headings(raw)
        for e in ch.get('tafseer') or []:
            text = (e.get('text') or '').strip().strip('"').strip()
            if not text:
                continue
            pos = locate(raw, text)
            if pos < 0:
                rows.append({'chapter': n, 'problem': 'not_contiguous', 'quote': text[:60]})
                continue
            owner, hpos = None, None
            for p, o in H:
                if p < pos:
                    owner, hpos = o, p
                else:
                    break
            if owner:
                d = pos - hpos
                if gap is None or d < gap:
                    rows.append({'chapter': n, 'problem': 'other_father', 'father': owner.strip('.'),
                                 'chars_after_name': d, 'quote': text[:60]})
    return rows

def main():
    ap = argparse.ArgumentParser(description='فحص نسب اقتباسات التفسير في صفحات الآباء')
    ap.add_argument('--pages', default=None, help='JSON فيه نص كل صفحة (اختياري: لو مفيش، يتخطى بهدوء)')
    ap.add_argument('--tafseer', required=True, help='JSON السفر اللي فيه tafseer')
    ap.add_argument('--gap', type=int, default=None,
                    help='اعرض بس الاقتباسات اللي جوه أول N حرف بعد اسم الأب (افتراضي: كلها)')
    ap.add_argument('--json', action='store_true', help='اطبع JSON بدل جدول')
    a = ap.parse_args()
    pages = load_pages(a.pages) if a.pages else {}
    book = json.load(open(a.tafseer, encoding='utf-8'))
    if not pages:
        print('attribution: مفيش نصوص صفحات — متخطّى')
        return 0
    rows = audit(pages, book, a.gap)
    total = sum(len(c.get('tafseer') or []) for c in book)
    if a.json:
        print(json.dumps({'pages': len(pages), 'entries': total, 'flagged': len(rows), 'rows': rows},
                         ensure_ascii=False, indent=1))
    else:
        print('pages: %d | entries: %d | flagged: %d' % (len(pages), total, len(rows)))
        for r in rows:
            if r['problem'] == 'other_father':
                print('  ch %-4s other_father  (%s, بعد %d حرف)  %s' % (r['chapter'], r['father'], r['chars_after_name'], r['quote']))
            else:
                print('  ch %-4s %s  %s' % (r['chapter'], r['problem'], r.get('quote', '')))
    return 1 if rows else 0

if __name__ == '__main__':
    sys.exit(main())
