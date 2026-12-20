# -*- coding: utf-8 -*-
"""يبني فهرس صغير لتابَي «دفاعيات/عقيدة»: عدد البنود لكل سفر/إصحاح.
   الهدف: تاب الدفاعيات يظهر من أول رسمة من غير تنزيل حزمة apch (٥٦٧ ك) كاملة."""
import gzip, json, os, re, glob

B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'bundle')
AR = '٠١٢٣٤٥٦٧٨٩'
def ap2norm(s):
    return ''.join(str(AR.index(ch)) if ch in AR else ch for ch in str(s or ''))

def ap2refs(title, maxch):
    t = ap2norm(title); out = []
    for m in re.finditer(r'[\u0621-\u064A]{2,}\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?', t):
        a = int(m.group(1)); b = int(m.group(2)) if m.group(2) else a
        out.append((a, b))
        i = m.end(); k = 0
        while k < 6:
            mm = re.match(r'\s*(?:و|،|,)\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?', t[i:])
            if not mm: break
            a2 = int(mm.group(1)); b2 = int(mm.group(2)) if mm.group(2) else a2
            out.append((a2, b2)); i += mm.end(); k += 1
    return [(a, b) for a, b in out if 1 <= a <= maxch]

idx = {}
for f in sorted(glob.glob(os.path.join(B, 'apch-*.json.gz'))):
    d = json.load(gzip.open(f, 'rt', encoding='utf-8'))
    for book, chapters in d.items():
        for key, item in chapters.items():
            n = item.get('n')
            if not n: continue
            o = len(item.get('objections') or []); dd = len(item.get('doctrines') or [])
            if not (o or dd): continue
            e = idx.setdefault(book, {}).setdefault(str(n), [0, 0])
            e[0] = max(e[0], o); e[1] = max(e[1], dd)

p2 = os.path.join(B, 'apolo2.json.gz')
if os.path.exists(p2):
    d = json.load(gzip.open(p2, 'rt', encoding='utf-8'))
    books = (d or {}).get('books') or {}
    for book, bk in books.items():
        maxch = 200
        for obj in (bk.get('objections') or []):
            refs = ap2refs(obj.get('title'), maxch)
            chs = range(refs[0][0], max(refs[0]) + 1) if refs else range(1, maxch + 1)
            for c in chs:
                e = idx.setdefault(book, {}).setdefault(str(c), [0, 0])
                e[0] = max(e[0], 1)

out = os.path.join(os.path.dirname(B), 'apch-index.json')
json.dump(idx, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('books:', len(idx), 'entries:', sum(len(v) for v in idx.values()), 'bytes:', os.path.getsize(out))

# ---- فهرس وجود تابَي «ملخص» و«الخلفية» (٥٧٧ ك كانت بتتنزّل عشان نعرف التاب موجود ولا لأ) ----
tabs = {'ap': idx, 'sum': {}, 'bg': {}}
for f in sorted(glob.glob(os.path.join(B, 'sum-*.json.gz'))):
    d = json.load(gzip.open(f, 'rt', encoding='utf-8'))
    for book, arr in (d or {}).items():
        if isinstance(arr, list) and arr:
            tabs['sum'].setdefault(book, [])
            for x in arr:
                n = (x.get('k') if x.get('k') is not None else x.get('n')) if isinstance(x, dict) else None
                if n is not None and str(n) not in tabs['sum'][book]:
                    tabs['sum'][book].append(str(n))
for f in sorted(glob.glob(os.path.join(B, 'bg-*.json.gz'))):
    d = json.load(gzip.open(f, 'rt', encoding='utf-8'))
    for book, arr in (d or {}).items():
        if isinstance(arr, list) and arr:
            e = tabs['bg'].setdefault(book, {})
            for x in arr:
                if isinstance(x, dict):
                    k = x.get('k') if x.get('k') is not None else x.get('n')
                    if k is not None: e[str(k)] = 1
out2 = os.path.join(os.path.dirname(B), 'tabs-index.json')
json.dump(tabs, open(out2, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('tabs-index bytes:', os.path.getsize(out2), '| sum books:', len(tabs['sum']), '| bg books:', len(tabs['bg']))
