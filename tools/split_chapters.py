#!/usr/bin/env python3
"""Split each chapter/data/<book>.<hash>.json into chapter/data/c/<hash>/<n>.json so the app can
open one chapter without downloading the whole book. Re-run after the book files change."""
import json, os, re, shutil, sys
ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'chapter')
B = json.load(open(os.path.join(ROOT, 'books.json'), encoding='utf-8'))['books']
out = os.path.join(ROOT, 'data', 'c')
keep = set()
n_write = 0
n_skip = 0
idx = {'build': None, 'books': []}
ck = lambda c: str(c.get('k') if c.get('k') is not None else c['n'])
def chentry(c):
    e = {'n': c['n'], 'c': c.get('c', 0)}
    if c.get('k') is not None: e['k'] = c['k']
    if c.get('add'): e['add'] = 1
    return e
for b in B:
    m = re.search(r'\.([0-9a-f]+)\.json$', b['file'])
    if not m: continue
    h = m.group(1); keep.add(h)
    os.makedirs(os.path.join(out, h), exist_ok=True)
    json.dump(b['ch'], open(os.path.join(out, h, 'ch.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    idx['books'].append(dict({k: v for k, v in b.items() if k != 'ch'}, ch=[chentry(c) for c in b['ch']]))
    if b.get('ap'):
        ma = re.search(r'\.([0-9a-f]+)\.json$', b['ap'])
        if ma and ma.group(1) not in keep:
            ah = ma.group(1); keep.add(ah)
            ad = os.path.join(out, ah)
            if not os.path.isdir(ad):
                os.makedirs(ad)
                A = json.load(open(os.path.join(ROOT, 'data', b['ap']), encoding='utf-8'))
                dump = lambda name, o: json.dump(o, open(os.path.join(ad, name), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
                dump('book.json', A.get('book') or {})
                have = {c['n']: c for c in A.get('chapters', [])}
                for c in b['ch']:
                    dump('a%s.json' % ck(c), have.get(c['n']) or {})
    d = os.path.join(out, h)
    for c in json.load(open(os.path.join(ROOT, 'data', b['file']), encoding='utf-8')):
        p = os.path.join(d, '%s.json' % ck(c))
        new = json.dumps(c, ensure_ascii=False, separators=(',', ':'))
        old = open(p, encoding='utf-8').read() if os.path.exists(p) else None
        if old == new:
            n_skip += 1
            continue
        open(p, 'w', encoding='utf-8').write(new)
        n_write += 1
idx['build'] = json.load(open(os.path.join(ROOT, 'books.json'), encoding='utf-8')).get('build')
json.dump(idx, open(os.path.join(ROOT, 'books-index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if os.path.isdir(out):
    for h in os.listdir(out):
        if h not in keep: shutil.rmtree(os.path.join(out, h))
print('books', len(keep), 'files', sum(len(f) for _, _, f in os.walk(out)))
print('اتكتب %d ملف · اتخطّى %d ملف مطابق' % (n_write, n_skip))

# كل بناء لازم يعدّي فحص الفهرس (٧٣ سفر / ١٣٣٧ إصحاح / مفيش سفر «تتمة»)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check_canon
raise SystemExit(check_canon.main())
