#!/usr/bin/env python3
"""فحص الفهرس: ٧٣ سفر بالظبط، مفيش سفر اسمه «تتمة …»، ومجموع الإصحاحات ١٣٣٧.

بيشتغل لوحده:            python3 tools/check_canon.py
وبيشتغل تلقائيًا في آخر  tools/split_chapters.py (يعني مع كل بناء).
لو الفحص فشل بيرجع بكود ١ وبيطبع سبب الفشل.
"""
import json, os, re, sys

EXPECT_BOOKS = 73
EXPECT_CH = 1337
ADDITION = re.compile(r'تتمة')
LEGACY_IDS = ('daa', 'esa')


def check(root):
    errs = []
    chapter = os.path.join(root, 'chapter')
    idx_p = os.path.join(chapter, 'books-index.json')
    bj_p = os.path.join(chapter, 'books.json')
    for p in (idx_p, bj_p):
        if not os.path.isfile(p):
            return ['ملف ناقص: ' + p]
    idx = json.load(open(idx_p, encoding='utf-8'))
    bj = json.load(open(bj_p, encoding='utf-8'))
    books = idx['books']
    src = {b['id']: b for b in bj['books']}

    # ١) عدد الأسفار
    if len(books) != EXPECT_BOOKS:
        errs.append('عدد الأسفار %d، والمطلوب %d' % (len(books), EXPECT_BOOKS))
    if len(bj['books']) != EXPECT_BOOKS:
        errs.append('books.json فيه %d سفر، والمطلوب %d' % (len(bj['books']), EXPECT_BOOKS))

    # ٢) ممنوع أي سفر «تتمة» كسفر مستقل
    for b in books + bj['books']:
        if ADDITION.search(b['name']):
            errs.append('سفر مستقل اسمه «%s» (id=%s) — لازم يكون إصحاحات جوه السفر الأصلي' % (b['name'], b['id']))
        if b['id'] in LEGACY_IDS:
            errs.append('سفر قديم لسه موجود: %s' % b['id'])

    # ٣) مجموع الإصحاحات
    total = sum(len(b['ch']) for b in books)
    if total != EXPECT_CH:
        errs.append('مجموع الإصحاحات %d، والمطلوب %d' % (total, EXPECT_CH))
    if sum(len(b['ch']) for b in bj['books']) != EXPECT_CH:
        errs.append('books.json: مجموع الإصحاحات مش %d' % EXPECT_CH)

    # ٤) تكرار المعرّفات ومفاتيح الإصحاحات
    ids = [b['id'] for b in books]
    if len(ids) != len(set(ids)):
        errs.append('معرّفات أسفار مكرّرة: %s' % sorted({i for i in ids if ids.count(i) > 1}))
    for b in books:
        keys = [str(c.get('k') if c.get('k') is not None else c['n']) for c in b['ch']]
        dup = sorted({k for k in keys if keys.count(k) > 1})
        if dup:
            errs.append('%s: مفاتيح إصحاح مكرّرة %s' % (b['id'], dup))

    # ٥) الملفات والفهارس متطابقة
    for b in books:
        s = src.get(b['id'])
        if not s:
            errs.append('%s: مش موجود في books.json' % b['id']); continue
        f = os.path.join(chapter, 'data', b['file'])
        if not os.path.isfile(f):
            errs.append('%s: ملف النص ناقص %s' % (b['id'], b['file'])); continue
        txt = json.load(open(f, encoding='utf-8'))
        if len(txt) != len(b['ch']):
            errs.append('%s: الفهرس فيه %d إصحاح والنص فيه %d' % (b['id'], len(b['ch']), len(txt)))
        h = (re.search(r'\.([0-9a-f]+)\.json$', b['file']) or [None, ''])[1]
        for c, t in zip(b['ch'], txt):
            k = str(c.get('k') if c.get('k') is not None else c['n'])
            if not os.path.isfile(os.path.join(chapter, 'data', 'c', h, k + '.json')):
                errs.append('%s: ملف الإصحاح %s ناقص في data/c/%s/' % (b['id'], k, h))
            if not (t.get('v') or []):
                errs.append('%s %s: الإصحاح فاضي من النص' % (b['id'], k))
    return errs


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    errs = check(root)
    if errs:
        print('فشل الفحص (%d):' % len(errs))
        for e in errs[:40]:
            print('  - ' + e)
        if len(errs) > 40:
            print('  … و%d غيرها' % (len(errs) - 40))
        return 1
    idx = json.load(open(os.path.join(root, 'chapter', 'books-index.json'), encoding='utf-8'))
    ot = sum(1 for b in idx['books'] if b['test'] == 'OT')
    print('الفحص نجح: %d سفرًا (%d عهد قديم + %d عهد جديد)، %d إصحاحًا، مفيش سفر «تتمة».'
          % (len(idx['books']), ot, len(idx['books']) - ot, sum(len(b['ch']) for b in idx['books'])))
    return 0


if __name__ == '__main__':
    sys.exit(main())
