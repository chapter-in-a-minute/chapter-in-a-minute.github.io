#!/usr/bin/env python3
"""فحص اتساق المصدر مع المقسّم — لكل سفر ولكل إصحاح.

المقسّم (chapter/data/c/<hash>/<n>.json) هو اللي التطبيق بيقراه وبيعرضه للقارئ،
والمصدر (chapter/data/<book>.<hash>.json) ملف مصدر. أي فرق في عدد السندات (f)
بين الاتنين معناه إن إعادة توليد من المصدر هتمسح سندات ظاهرة للقارئ.

الاستخدام:
  python3 tools/check-source-sync.py            # يطبع الفروق ويرجع 1 لو فيه فرق
  python3 tools/check-source-sync.py --dir .    # نفس الشيء من جذر الريبو
"""
import json, os, sys

def find_root(argv):
    if '--dir' in argv:
        return argv[argv.index('--dir') + 1]
    return '.'

def main():
    root = find_root(sys.argv[1:])
    ch = os.path.join(root, 'chapter')
    idx_p = os.path.join(ch, 'books-index.json')
    if not os.path.isfile(idx_p):
        print('فحص الاتساق: books-index.json مش موجود')
        return 1
    idx = json.load(open(idx_p, encoding='utf-8'))
    books = []
    def walk(o):
        if isinstance(o, dict):
            if 'id' in o and 'file' in o and 'ch' in o:
                books.append((o['id'], o['file'], o['file'].split('.')[1], o.get('name', o['id'])))
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(idx)
    bad = []
    for bid, fname, h, name in books:
        sp = os.path.join(ch, 'data', fname)
        if not os.path.isfile(sp):
            bad.append((name, 'المصدر مش موجود', 0, 0)); continue
        try:
            src = json.load(open(sp, encoding='utf-8'))
        except Exception:
            bad.append((name, 'المصدر مش قابل للقراءة', 0, 0)); continue
        chs = src if isinstance(src, list) else (src.get('chapters') or [])
        s_n = s_f = p_n = p_f = 0
        for c in chs:
            fp = os.path.join(ch, 'data', 'c', h, '%s.json' % c.get('n'))
            if not os.path.isfile(fp):
                continue
            j = json.load(open(fp, encoding='utf-8'))
            pts = j if isinstance(j, list) else (j.get('points') or j.get('pts') or [])
            spts = c.get('pts') or []
            if len(pts) != len(spts):
                bad.append((name, 'عدد نقاط مختلف في إصحاح %s (%d مقابل %d)' % (c.get('n'), len(spts), len(pts)), 0, 0))
                continue
            s_n += len(spts); p_n += len(pts)
            s_f += sum(1 for x in spts if isinstance(x.get('f'), dict) and x['f'].get('who'))
            p_f += sum(1 for x in pts if isinstance(x.get('f'), dict) and x['f'].get('who'))
        if s_f != p_f:
            bad.append((name, 'سندات مختلفة', s_f, p_f))
    if bad:
        print('فحص الاتساق: %d سفر فيهم فرق بين المصدر والمقسّم ❌' % len(bad))
        for name, why, s, p in bad[:20]:
            print('  ✗ %s — %s%s' % (name, why, (' (مصدر %d / مقسّم %d)' % (s, p)) if s or p else ''))
        return 1
    print('فحص الاتساق: المصدر والمقسّم متطابقين في كل الأسفار ✅')
    return 0

if __name__ == '__main__':
    sys.exit(main())
