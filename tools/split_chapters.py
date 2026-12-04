#!/usr/bin/env python3
"""Split each chapter/data/<book>.<hash>.json into chapter/data/c/<hash>/<n>.json so the app can
open one chapter without downloading the whole book. Re-run after the book files change."""
import json, os, re, shutil
ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'chapter')
B = json.load(open(os.path.join(ROOT, 'books.json'), encoding='utf-8'))['books']
out = os.path.join(ROOT, 'data', 'c')
keep = set()
idx = {'build': None, 'books': []}
for b in B:
    m = re.search(r'\.([0-9a-f]+)\.json$', b['file'])
    if not m: continue
    h = m.group(1); keep.add(h)
    os.makedirs(os.path.join(out, h), exist_ok=True)
    json.dump(b['ch'], open(os.path.join(out, h, 'ch.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    idx['books'].append(dict({k: v for k, v in b.items() if k != 'ch'}, ch=[{'n': c['n'], 'c': c.get('c', 0)} for c in b['ch']]))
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
                    dump('a%s.json' % c['n'], have.get(c['n']) or {})
    d = os.path.join(out, h)
    if os.path.exists(os.path.join(d, '1.json')): continue
    for c in json.load(open(os.path.join(ROOT, 'data', b['file']), encoding='utf-8')):
        json.dump(c, open(os.path.join(d, '%s.json' % c['n']), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
idx['build'] = json.load(open(os.path.join(ROOT, 'books.json'), encoding='utf-8')).get('build')
json.dump(idx, open(os.path.join(ROOT, 'books-index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if os.path.isdir(out):
    for h in os.listdir(out):
        if h not in keep: shutil.rmtree(os.path.join(out, h))
print('books', len(keep), 'files', sum(len(f) for _, _, f in os.walk(out)))
