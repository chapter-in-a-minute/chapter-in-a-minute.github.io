#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build-script.py — يحوّل سكريبت حلقة (ملف .md) إلى صفحة داخل تطبيق «سكربتات».

الاستخدام:
    python3 tools/build-script.py --md /path/Ep-02-....md --book gen --chapter 2

بيقرأ السكريبت بنفس الهيكل المعتمد (صفحة البيانات · المحاور · الافتتاحية ·
المحاور الستة · الخاتمة · ملحق الأقوال)، ويكتب:
    data/scripts/<book>-<chapter>.json
ويحدّث data/books.json بحيث الإصحاح ده يبقى «جاهز» بعنوانه، وباقي الإصحاحات تفضل «قيد الإعداد».
"""
import argparse, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def parse(md):
    lines = md.split('\n')
    title = subtitle = None
    for l in lines:
        m = re.match(r'^#\s+«(.+?)»\s*[—-]\s*(.+)$', l.strip())
        if m:
            title, subtitle = m.group(1).strip(), m.group(2).strip()
            break
    if not title:
        raise SystemExit('مفيش عنوان في أول السكريبت بالشكل: # «العنوان» — السفر الإصحاح')

    def section(name):
        out, on = [], False
        for l in lines:
            if l.startswith('### '):
                on = l[4:].strip() == name
                continue
            if l.startswith('## '):
                if on:
                    break
                continue
            if on:
                out.append(l)
        return out

    axes = []
    for l in section('المحاور الستة'):
        m = re.match(r'^(\d+)\.\s*(.+)$', l.strip())
        if m:
            axes.append({'n': int(m.group(1)), 'text': m.group(2).strip()})

    sources = [l.strip()[2:].strip() for l in section('المراجع المستخدمة') if l.strip().startswith('- ')]

    legend = []
    for l in section('دليل الرموز'):
        m = re.match(r'^-\s*\*\*(.+?)\*\*\s*[—-]\s*(.+)$', l.strip())
        if m:
            legend.append({'mark': m.group(1).strip(), 'desc': m.group(2).strip()})

    starts = [i for i, l in enumerate(lines) if l.startswith('## الافتتاحية')]
    ends = [i for i, l in enumerate(lines) if l.startswith('## ملحق')]
    if not starts:
        raise SystemExit('مفيش «## الافتتاحية» في السكريبت')
    body = lines[starts[0]:ends[0] if ends else len(lines)]

    sections, cur, pending, i = [], None, None, 0
    while i < len(body):
        l = body[i].strip()
        if not l or l == '---':
            i += 1
            continue
        if l.startswith('## '):
            t = l[3:].strip()
            m = re.match(r'^(.*?)\s*\(([^)]*)\)\s*$', t)
            name, tm = (m.group(1).strip(), m.group(2).strip()) if m else (t, '')
            cur = {'title': name, 'time': tm, 'blocks': []}
            sections.append(cur)
            i += 1
            continue
        if cur is None:
            i += 1
            continue
        if l == '[توقف]':
            cur['blocks'].append({'t': 'pause'}); i += 1; continue
        if l.startswith('[آية على الشاشة]'):
            pending = 'verse'; i += 1; continue
        if l.startswith('[اقتباس على الشاشة]'):
            pending = 'quote'; i += 1; continue
        if l.startswith('[بطاقة:'):
            cur['blocks'].append({'t': 'card', 'text': l[len('[بطاقة:'):].rstrip(']').strip()})
            i += 1; continue
        if l.startswith('>'):
            q = []
            while i < len(body) and body[i].strip().startswith('>'):
                q.append(body[i].strip()[1:].strip()); i += 1
            text, attr = [], ''
            for ql in q:
                if ql.startswith('—') or ql.startswith('–'):
                    attr = ql.lstrip('—–').strip()
                elif ql:
                    text.append(ql)
            txt = re.sub(r'^«|»$', '', ' '.join(text)).strip()
            cur['blocks'].append({'t': 'quote', 'text': txt, 'ref': attr, 'screen': pending == 'quote'})
            pending = None
            continue
        if l.startswith('«') and l.rstrip().endswith(')'):
            m = re.match(r'^«(.+)»\s*\(([^()]*)\)$', l)
            if m:
                cur['blocks'].append({'t': 'verse', 'text': m.group(1).strip(),
                                      'ref': m.group(2).strip(), 'screen': pending == 'verse'})
                pending = None; i += 1; continue
        m = re.match(r'^\*\*(.+?)\*\*\s*(.*)$', l)
        if m:
            cur['blocks'].append({'t': 'lead', 'lead': m.group(1).strip(), 'text': m.group(2).strip()})
            i += 1; continue
        cur['blocks'].append({'t': 'p', 'text': l}); i += 1

    fathers = []
    for s in sections:
        for b in s['blocks']:
            if b['t'] == 'quote':
                fathers.append({'text': b['text'], 'ref': b['ref'], 'section': s['title'], 'time': s['time']})

    minutes = 20
    for l in lines:
        m = re.search(r'(\d+)\s*دقيقة', l)
        if m and l.strip().startswith('**'):
            minutes = int(m.group(1)); break

    return {'title': title, 'subtitle': subtitle, 'minutes': minutes, 'duration': '%d دقيقة' % minutes,
            'translation': 'فان دايك', 'axes': axes, 'sources': sources, 'legend': legend,
            'sections': sections, 'fathers': fathers}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--md', required=True)
    ap.add_argument('--book', required=True)
    ap.add_argument('--chapter', type=int, required=True)
    ap.add_argument('--out')
    a = ap.parse_args()

    md = open(a.md, encoding='utf-8').read()
    data = parse(md)

    books_path = os.path.join(ROOT, 'data', 'books.json')
    books = json.load(open(books_path, encoding='utf-8'))
    book = next((b for b in books['books'] if b['id'] == a.book), None)
    if not book:
        raise SystemExit('سفر غير معروف: ' + a.book)

    data.update({'id': '%s-%d' % (a.book, a.chapter), 'book': a.book, 'bookName': book['name'],
                 'chapter': a.chapter, 'ready': True})

    out = a.out or os.path.join(ROOT, 'data', 'scripts', '%s-%d.json' % (a.book, a.chapter))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    book.setdefault('readyChapters', {})[str(a.chapter)] = data['title']
    book['ready'] = True
    books['totalReady'] = sum(len(b.get('readyChapters', {})) for b in books['books'])
    json.dump(books, open(books_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)

    # حدّث قائمة الأصول في عامل الخدمة عشان الصفحة الجديدة تشتغل أوفلاين
    sw_path = os.path.join(ROOT, 'sw.js')
    sw = open(sw_path, encoding='utf-8').read()
    rel = 'data/scripts/%s-%d.json' % (a.book, a.chapter)
    if rel not in sw:
        sw = sw.replace("'data/scripts/gen-1.json',", "'data/scripts/gen-1.json',\n  '" + rel + "',")
        open(sw_path, 'w', encoding='utf-8').write(sw)

    print('كتبت %s · %d محور · %d قول · %d مقطع' % (
        out, len(data['axes']), len(data['fathers']), len(data['sections'])))


if __name__ == '__main__':
    main()
