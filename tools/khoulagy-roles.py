#!/usr/bin/env python3
"""يبني data/roles.json — مين بيتكلم في كل قطعة في الخولاجي.

بيتحسب من النص نفسه، بنفس القواعد اللي في app.js (roleSegs / isRubric):
  • سطر ليه صاحب معلن (الكاهن / الشماس / الشعب) بعد أول الجملة أو بعد نقطة.
  • التوجيه الطقسي: جملة تبدأ بفعل حركة أو «ثم / وبعد / وعندما …» أو برقم بند.

بيتشغّل من جذر الريبو:  python3 tools/khoulagy-roles.py
وبيكتب khoulagy/data/roles.json. مبيغيّرش أي نص.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'khoulagy', 'data')

ROLE = re.compile(r'(^|[.:؛!؟]\s*)(الكاهن|الشعب|الشماس)\s*(\([^)]{1,12}\))?\s*:')
RUB = re.compile(
    r'^(?:ثم|وبعد|وعندما|وعند|وحين|وبعدما|وعقب|وأثناء|وقبل|وأخير|وبعدها|وهنا|ثمَّ|'
    r'ويقف|ويأخذ|ويضع|ويرفع|ويقدم|ويغسل|ويلبس|ويجعل|ويرشم|ويصعد|وينزل|ويقول|ويقرأ|ويبدأ|'
    r'وينتهي|ويعطي|ويحمل|ويلف|ويبل|ويختار|ويذكر|ويصلي|ويخرج|ويدخل|ويغطي|وينشف|ويدور|ويسجد|'
    r'ويقبل|ويحل|ويفرش|ويجلس|ويقوم|وينحني|ويشير|ويأمر|ويتلو|ويتقدم|ويتجه|ويواجه|ويبارك|'
    r'ويصرف|ويصافح|ويسلم|ويرد|ويجيب|ويتكلم|وينطق|ويستمر|ويكمل|ويتمم|ويعود|ويبتدئ|ويرتل|وينشد|'
    r'يقف|يأخذ|يضع|يرفع|يقدم|يغسل|يلبس|يجعل|يرشم|يصعد|ينزل|يقول|يقرأ|يبدأ|ينتهي|يعطي|يحمل|يلف|'
    r'يبل|يختار|يذكر|يصلي|يخرج|يدخل|يغطي|ينشف|يدور|يسجد|يقبل|يحل|يفرش|يجلس|يقوم|ينحني|يشير|'
    r'يأمر|يتلو|يتقدم|يتجه|يواجه|يبارك|يصرف|يصافح|يسلم|يرد|يجيب|يتكلم|ينطق|يستمر|يكمل|يتمم|يعود|'
    r'يبتدئ|يرتل|ينشد|يمسح|يفتح|يغلق|يسكب|يصب|ينفخ|يرش|يشم|يمد|يبسط|يطوي|يتوجه|'
    r'الكاهن\s|الشماس\s|الشعب\s|الخديم\s|الشمامسة\s|الكهنة\s)')


def sentences(t):
    out, cur, i = [], '', 0
    while i < len(t):
        ch = t[i]; cur += ch
        if ch in '.؟!':
            j = i + 1
            while j < len(t) and t[j] == ' ':
                j += 1
            if j < len(t):
                out.append(cur); cur = ''; i = j; continue
        i += 1
    if cur.strip():
        out.append(cur)
    return out


def is_rubric(s):
    x = re.sub(r'^[\s+٭\-–—•*]+', '', s.strip())
    if re.match(r'^\d+\s*[-.)]\s', x):
        return True
    m = RUB.match(x)
    if not m:
        return False
    # فعل مبني للمتكلم (ويجعلنا / ويعطينا) ده صلاة مش توجيه
    word = x.split()[0] if x.split() else ''
    if re.search(r'(نا|ني)$', word.strip('،.:؛')):
        return False
    return True


def count_item(it):
    c = {'pr': 0, 'dk': 0, 'pp': 0, 'rb': 0}
    for s in it.get('sections', []):
        for b in s.get('b', []):
            marks = list(ROLE.finditer(b))
            pos = [0] + [m.start() + len(m.group(1)) for m in marks] + [len(b)]
            for i in range(len(pos) - 1):
                seg = b[pos[i]:pos[i+1]].strip()
                if not seg:
                    continue
                if i >= 1:
                    who = marks[i-1].group(2)
                    c['pr' if who == 'الكاهن' else ('dk' if who == 'الشماس' else 'pp')] += 1
                else:
                    for sn in sentences(seg):
                        if sn.strip() and is_rubric(sn):
                            c['rb'] += 1
    return c


def main():
    out = {}
    for f in ('basil', 'gregory', 'cyril', 'fractions'):
        d = json.load(open(os.path.join(DATA, f + '.json'), encoding='utf-8'))
        for it in d['items']:
            out[it['id']] = count_item(it)
    with open(os.path.join(DATA, 'roles.json'), 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    tot = {k: sum(v[k] for v in out.values()) for k in ('pr', 'dk', 'pp', 'rb')}
    print('items', len(out), 'counts', tot)


if __name__ == '__main__':
    main()
