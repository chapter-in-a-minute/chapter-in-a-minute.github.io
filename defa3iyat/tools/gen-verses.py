#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني data/verses.json — فهرس الإصحاحات اللي التطبيق بيعرض منه البنود.

القاعدة: **كل بند في data/b/*.json لازم يكون في الفهرس**، شبهة كان أو درس.
مفيش استثناء لأي نوع. (النسخة الأولى كانت بتستثني البنود العقيدية بسطر
`if it.get('doctrine'): continue`، فضل ٣٩٨١ بند مش ظاهر للمستخدم.)

الترتيب: بنود كل إصحاح بترتيب ورودها في ملف السفر، وترتيب مفاتيح الإصحاحات
زي ما هو في الملف الحالي.

الاستخدام:
  python3 tools/gen-verses.py            # يكتب data/verses.json
  python3 tools/gen-verses.py --check    # يفحص بس ويفشل لو فيه بند بره الفهرس
"""
import json, os, sys, glob, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
OUT = os.path.join(DATA, 'verses.json')

def axis_ids():
    """بنود المحاور بتظهر من لوحة المحور، مش من قايمة الإصحاح — منسيبها زي ما هي."""
    ids = set()
    for f in glob.glob(os.path.join(DATA, 'axis', '*.json')):
        for it in json.load(open(f, encoding='utf-8')).get('items') or []:
            ids.add((it['b'], it['id']))
    return ids


def build():
    cur = json.load(open(OUT, encoding='utf-8'))
    ax = axis_ids()
    by_book = collections.OrderedDict()
    for f in sorted(glob.glob(os.path.join(DATA, 'b', '*.json'))):
        d = json.load(open(f, encoding='utf-8'))
        seq = collections.OrderedDict()
        for iid, it in d['items'].items():
            if (d['id'], iid) in ax:
                continue
            seq.setdefault(str(it.get('chapter') or '0'), []).append(iid)
        by_book[d['id']] = seq
    out = collections.OrderedDict()
    for b, seq in by_book.items():
        nb = collections.OrderedDict()
        for ch in cur.get(b, {}):                    # نفس ترتيب المفاتيح الحالي
            nb[ch] = list(seq.get(ch) or cur[b][ch])
        for ch, lst in seq.items():                  # أي إصحاح جديد
            if ch not in nb:
                nb[ch] = lst
        out[b] = nb
    return out

def main():
    new = build()
    text = json.dumps(new, ensure_ascii=False, separators=(',', ':'))
    ids = [i for chs in new.values() for v in chs.values() for i in v]
    ax = axis_ids(); orphan = []
    for f in sorted(glob.glob(os.path.join(DATA, 'b', '*.json'))):
        d = json.load(open(f, encoding='utf-8'))
        have = set()
        for ch, lst in (new.get(d['id']) or {}).items():
            have.update(lst)
        for iid in d['items']:
            if iid not in have and (d['id'], iid) not in ax:
                orphan.append((d['id'], iid))
    if orphan:
        print('بنود بلا طريق (%d): %s' % (len(orphan), orphan[:5]), file=sys.stderr)
        return 3
    if len(ids) != len(set(ids)):
        print('مكرر في الفهرس — وقف', file=sys.stderr); return 2
    if '--check' in sys.argv:
        cur = open(OUT, encoding='utf-8').read()
        if cur != text:
            print('الفهرس مش مطابق: لازم يتولّد من جديد', file=sys.stderr); return 1
        print('الفهرس مطابق — %d بند في %d سفر' % (len(ids), len(new)))
        return 0
    open(OUT, 'w', encoding='utf-8').write(text)
    print('اتكتب %d بند في %d سفر' % (len(ids), len(new)))
    return 0

if __name__ == '__main__':
    sys.exit(main())
