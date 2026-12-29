#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build-script.py — يحوّل سكريبتات الحلقات (.md) إلى صفحات داخل تطبيق «سكربتات».

بيقرا الشكلين المعتمدين:
  • ملف حلقة واحدة   (زي «في البدء»):  # «العنوان» — تكوين ١ ... ## الافتتاحية ...
  • ملف عدة حلقات    (زي المزامير واللاويين):  ## الحلقة ٥٥: مزمور ٥٥ ... / ## الحلقة الأولى — اللاويين ١ ...

الاستخدام:
    python3 tools/build-script.py --md حلقة.md --book gen --chapter 1
    python3 tools/build-script.py --md حلقات.md --book lev --all

لكل حلقة بيكتب data/scripts/<book>-<n>.json، وبيعلّم الإصحاح جاهز في data/books.json
بعنوانه، وبيضيف الملفات لقائمة الأوفلاين في sw.js.
"""
import argparse, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
AR = '٠١٢٣٤٥٦٧٨٩'

BOOKWORDS = {
    'gen': ['تكوين', 'التكوين'], 'exo': ['خروج', 'الخروج'], 'lev': ['لاويين', 'اللاويين'],
    'num': ['عدد', 'العدد'], 'de': ['تثنية', 'التثنية'], 'psa': ['مزمور', 'المزامير', 'مزامير'],
}


def num(s):
    """يحوّل الأرقام العربية لإنجليزي."""
    return int(str(s).translate(str.maketrans(AR, '0123456789')))


def clean_md(s):
    s = re.sub(r'\*\*(.+?)\*\*', r'\1', s)
    return s.strip()


def parse_meta(lines):
    """**المدة:** ٢٠ دقيقة · **المحاور:** ٦ · **العنوان على الشاشة:** ..."""
    out = {}
    for l in lines:
        t = clean_md(l)
        for key, name in (('المدة', 'duration'), ('المحاور', 'axes_n'), ('العنوان على الشاشة', 'screen_title')):
            if t.startswith(key + ':'):
                out[name] = t.split(':', 1)[1].strip()
    return out


def blocks_from(lines, pending_ref=None):
    """يبني بلوكات مقطع واحد."""
    out = []
    pending = None          # 'verse' أو 'quote'
    pending_ref = pending_ref
    i = 0
    while i < len(lines):
        l = lines[i].strip()
        if not l or l == '---':
            i += 1
            continue
        if l.startswith('['):
            m = re.match(r'^\[(.+?)\]', l)
            tag = m.group(1) if m else l
            rest = l[m.end():].strip() if m else ''
            if tag.startswith('توقف'):
                out.append({'t': 'pause'}); i += 1; continue
            if tag.startswith('آية على الشاشة'):
                pending = 'verse'
                r = tag.split(':', 1)[1].strip() if ':' in tag else rest.strip(' :')
                if r:
                    pending_ref = r
                i += 1; continue
            if tag.startswith('اقتباس على الشاشة'):
                pending = 'quote'; i += 1; continue
            if tag.startswith('بطاقة'):
                txt = tag.split(':', 1)[1].strip() if ':' in tag else rest.strip(' :—')
                if txt:
                    out.append({'t': 'card', 'text': txt})
                i += 1; continue
            i += 1; continue
        if l.startswith('>'):
            q = []
            while i < len(lines) and lines[i].strip().startswith('>'):
                q.append(lines[i].strip()[1:].strip()); i += 1
            # سطر فاضي بين نص الاقتباس وسطر اسم الأب — نكمل نفس الاقتباس بس لو اللي بعده اسم أب
            while (i + 1 < len(lines) and not lines[i].strip()
                   and lines[i + 1].strip().startswith('>')
                   and lines[i + 1].strip()[1:].strip()[:1] in ('—', '–')):
                i += 1
                while i < len(lines) and lines[i].strip().startswith('>'):
                    q.append(lines[i].strip()[1:].strip()); i += 1
                break
            text, attr = [], ''
            for ql in q:
                if ql.startswith('—') or ql.startswith('–'):
                    attr = ql.lstrip('—–').strip()
                elif ql:
                    text.append(ql)
            txt = ' '.join(text)
            if attr:
                out.append({'t': 'quote', 'text': re.sub(r'^«|»$', '', txt).strip(),
                            'ref': attr, 'screen': pending == 'quote'})
                pending = None
            else:
                ref = pending_ref or ''
                m = re.search(r'\(([^()]*[٠-٩0-9][^()]*)\)\s*$', txt)
                if m:
                    ref = m.group(1).strip()
                    txt = txt[:m.start()].strip()
                out.append({'t': 'verse', 'text': re.sub(r'^«|»$', '', txt).strip(),
                            'ref': ref, 'screen': pending == 'verse'})
                # الآية اللي بعدها في نفس المقطع تفضل «على الشاشة» برضه
            i += 1; continue
        m = re.match(r'^([٠-٩0-9]+)\s+(.+)$', l)
        if m and len(l) > 12:
            out.append({'t': 'vline', 'n': num(m.group(1)), 'text': m.group(2).strip()})
            i += 1; continue
        m = re.match(r'^\*\*(.+?)\*\*\s*(.*)$', l)
        if m:
            out.append({'t': 'lead', 'lead': m.group(1).strip(), 'text': m.group(2).strip()})
            i += 1; continue
        if l.startswith('«') and l.rstrip().endswith(')'):
            m = re.match(r'^«(.+)»\s*\(([^()]*)\)$', l)
            if m:
                out.append({'t': 'verse', 'text': m.group(1).strip(), 'ref': m.group(2).strip(),
                            'screen': pending == 'verse'})
                pending = None; i += 1; continue
        out.append({'t': 'p', 'text': l}); i += 1
    return out


def sections_from(lines):
    """يقسّم محتوى الحلقة على العناوين (## أو ###) اللي جوه الحلقة."""
    secs, cur = [], None
    buf = []
    def flush():
        if cur is not None:
            cur['blocks'] = blocks_from(buf)
            secs.append(cur)
    for l in lines:
        m = re.match(r'^#{2,4}\s+(.+?)\s*$', l)
        if m:
            flush(); buf = []
            t = m.group(1).strip()
            mm = re.match(r'^(.*?)\s*\(([^)]*)\)\s*$', t)
            name, tm = (mm.group(1).strip(), mm.group(2).strip()) if mm and re.search(r'[٠-٩0-9]', mm.group(2)) else (t, '')
            cur = {'title': name, 'time': tm, 'blocks': []}
        elif cur is not None:
            buf.append(l)
    flush()
    return [s for s in secs if s['blocks']]


def episode_title(header, book_id):
    """عنوان الحلقة: آخر نص بين «» أو اللي بعد الشرطة."""
    m = re.findall(r'«(.+?)»', header)
    if m:
        return m[-1].strip()
    m = re.search(r'[—–-]\s*(.+)$', header)
    return m.group(1).strip() if m else header


def episode_number(header, book_id):
    h = re.sub(r'\([^)]*الكنسي[^)]*\)', '', header)
    for w in BOOKWORDS.get(book_id, []):
        m = re.search(w + r'\s*([٠-٩0-9]+)', h)
        if m:
            return num(m.group(1))
    m = re.search(r'([٠-٩0-9]+)', h)
    return num(m.group(1)) if m else None


def episode_alt(header):
    m = re.search(r'الكنسي\s*([٠-٩0-9]+)', header)
    return num(m.group(1)) if m else None


def split_episodes(lines):
    """يرجّع [(header_line, [lines...])] لكل حلقة في الملف."""
    idx = [i for i, l in enumerate(lines) if re.match(r'^##\s+الحلقة', l.strip())]
    if not idx:
        return [(None, lines)]
    eps = []
    for k, i in enumerate(idx):
        end = idx[k + 1] if k + 1 < len(idx) else len(lines)
        eps.append((lines[i].strip(), lines[i + 1:end]))
    return eps


def parse_file(md, book_id):
    lines = md.split('\n')
    eps = split_episodes(lines)
    out = []
    for header, body in eps:
        if header is None:
            title = None
            for l in body:
                m = re.match(r'^#\s+«(.+?)»\s*[—-]\s*(.+)$', l.strip())
                if m:
                    title = m.group(1).strip(); break
            meta = parse_meta(body[:20])
            chapter = None
            for l in body[:5]:
                m = re.search(r'([٠-٩0-9]+)', l)
                if m and ('تكوين' in l or 'الاصحاح' in l or 'الإصحاح' in l):
                    chapter = num(m.group(1)); break
            out.append({'header': None, 'title': title, 'chapter': chapter, 'alt': None,
                        'meta': meta, 'lines': body})
            continue
        out.append({'header': header,
                    'title': episode_title(header, book_id),
                    'chapter': episode_number(header, book_id),
                    'alt': episode_alt(header),
                    'meta': parse_meta(body[:12]),
                    'lines': body})
    return out


def merge_explanations(secs):
    """«الشرح» بعد عنوان المحور بيتدمج معاه — قسم واحد لكل محور."""
    out = []
    for s in secs:
        if out and s['title'].strip().rstrip(':') in ('الشرح', 'الشرح والتفسير', 'التفسير'):
            out[-1]['blocks'].extend(s['blocks'])
            continue
        out.append(s)
    return out


def build_episode(ep, book_id, book_name):
    secs = merge_explanations(sections_from(ep['lines']))
    fathers = []
    for s in secs:
        for b in s['blocks']:
            if b['t'] == 'quote':
                fathers.append({'text': b['text'], 'ref': b['ref'], 'section': s['title'], 'time': s['time']})
    duration = ep['meta'].get('duration', '20 دقيقة')
    m = re.search(r'([٠-٩0-9]+)', duration)
    minutes = num(m.group(1)) if m else 20
    axes = ep['meta'].get('axes_n')
    axes_n = num(re.search(r'([٠-٩0-9]+)', axes).group(1)) if axes and re.search(r'([٠-٩0-9]+)', axes) else \
        sum(1 for s in secs if 'المحور' in s['title'])
    return {
        'id': '%s-%d' % (book_id, ep['chapter']),
        'book': book_id, 'bookName': book_name, 'chapter': ep['chapter'],
        'alt': ep['alt'],
        'title': ep['title'],
        'subtitle': ep['meta'].get('screen_title', ''),
        'minutes': minutes, 'duration': '%d دقيقة' % minutes,
        'translation': 'فان دايك',
        'axesCount': axes_n,
        'axes': [], 'sources': [], 'legend': [
            {'mark': '[توقف]', 'desc': 'وقفة قصيرة، صمت أمام الكاميرا.'},
            {'mark': '[آية على الشاشة]', 'desc': 'تُعرض الآية على الشاشة، ويُقرأ نصها بصوت عالٍ.'},
            {'mark': '[اقتباس على الشاشة]', 'desc': 'يُعرض قول الأب على الشاشة.'},
            {'mark': '[بطاقة]', 'desc': 'بطاقة عنوان المحور على الشاشة.'}],
        'sections': secs, 'fathers': fathers, 'ready': True,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--md', required=True)
    ap.add_argument('--book', required=True)
    ap.add_argument('--chapter', type=int)
    ap.add_argument('--all', action='store_true', help='كل الحلقات اللي في الملف')
    ap.add_argument('--out')
    a = ap.parse_args()

    books_path = os.path.join(ROOT, 'data', 'books.json')
    books = json.load(open(books_path, encoding='utf-8'))
    book = next((b for b in books['books'] if b['id'] == a.book), None)
    if not book:
        raise SystemExit('سفر غير معروف: ' + a.book)

    md = open(a.md, encoding='utf-8').read()
    eps = parse_file(md, a.book)
    if not a.all:
        eps = [e for e in eps if e['chapter'] == a.chapter]
        if not eps:
            raise SystemExit('مفيش حلقة للإصحاح %s في الملف' % a.chapter)

    sw_path = os.path.join(ROOT, 'sw.js')
    sw = open(sw_path, encoding='utf-8').read()
    done = []
    for ep in eps:
        if not ep['chapter']:
            print('!! حلقة من غير رقم:', ep['header'])
            continue
        data = build_episode(ep, a.book, book['name'])
        out = os.path.join(ROOT, 'data', 'scripts', '%s-%d.json' % (a.book, data['chapter']))
        os.makedirs(os.path.dirname(out), exist_ok=True)
        json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        book.setdefault('readyChapters', {})[str(data['chapter'])] = data['title']
    if os.path.exists(os.path.join(ROOT, 'data', 'intro-%s.json' % a.book)):
        book['hasIntro'] = True
        rel = 'data/scripts/%s-%d.json' % (a.book, data['chapter'])
        if rel not in sw:
            sw = sw.replace("'data/books.json',", "'" + rel + "',\n  'data/books.json',", 1)
        done.append('%s → %s (%d مقطع · %d قول)' % (data['chapter'], data['title'], len(data['sections']), len(data['fathers'])))

    book['ready'] = bool(book.get('readyChapters'))
    books['totalReady'] = sum(len(b.get('readyChapters', {})) for b in books['books'])
    json.dump(books, open(books_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    open(sw_path, 'w', encoding='utf-8').write(sw)
    print('\n'.join(done))
    print('إجمالي الجاهز:', books['totalReady'])


if __name__ == '__main__':
    main()
