#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""استعلام آية على فهرس المدى الآبائي.
الاستخدام: python3 verse-lookup.py "إرميا" 52 12 [ملف.csv أو .csv.gz]
الافتراضي: ranges-index-v9.csv.gz الموجود بجانب السكربت.
لو الملف فيه عمود «النص» (الـcorpus الكامل) بيطبع الاقتباس كمان."""
import csv, sys, os, re, gzip, io
csv.field_size_limit(10**9)
DIG = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
TR = str.maketrans({'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي'})
ALIAS = {'فيلبي': 'فيليبي', 'فليبي': 'فيليبي', 'عبريين': 'عبرانيين', 'مزمور': 'مزامير', 'الرؤيا': 'رويا'}

def canon(s):
    b = (s or '').translate(DIG).translate(TR)
    b = re.sub(r'[\u064B-\u0652\u0670\u0640]', '', b)
    b = re.sub(r'[^\w]+', ' ', b).strip()
    b = re.sub(r'^(ال)(?=\S)', '', b)
    b = re.sub(r'^سفر\s+', '', b)
    return ALIAS.get(b, b)

def rows(path):
    op = gzip.open if path.endswith('.gz') else open
    with op(path, 'rt', encoding='utf-8-sig', newline='') as f:
        for r in csv.DictReader(f):
            yield r

def main(book, ch, vs, path):
    want, hits = canon(book), []
    for r in rows(path):
        if r.get('صالح', 'نعم') != 'نعم': continue
        if r.get('طريقة_المرساة') == 'فقرة مشكولة': continue
        if canon(r.get('السفر')) != want: continue
        chs = re.findall(r'\d+', (r.get('الإصحاح') or '').translate(DIG))
        mm = re.findall(r'\d+', (r.get('مدى_القسم') or '').translate(DIG))
        if not chs or not mm or int(chs[0]) != int(ch): continue
        lo, hi = int(mm[0]), int(mm[-1])
        if hi < lo: lo, hi = hi, lo
        if lo <= int(vs) <= hi: hits.append(r)
    print('%s %s:%s — %d نتيجة (من %s)' % (book, ch, vs, len(hits), os.path.basename(path)))
    for h in hits:
        print('• %s | %s | مدى %s' % (h.get('الأب', ''), h.get('المصدر') or h.get('العمل', ''), h.get('مدى_القسم', '')))
        if h.get('النص'): print('   %s' % h['النص'][:160].replace('\n', ' '))
        print('   %s' % h.get('الرابط', ''))

if __name__ == '__main__':
    a = sys.argv[1:]
    here = os.path.dirname(os.path.abspath(__file__))
    main(a[0], a[1], a[2], a[3] if len(a) > 3 else os.path.join(here, 'ranges-index-v9.csv.gz'))
