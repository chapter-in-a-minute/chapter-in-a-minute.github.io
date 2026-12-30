#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""توحيد الأرقام في ملفات السكربتات: أرقام لاتينية في time و ref فقط، والنص يتسيب زي ما هو.
كمان توحيد اسم الأب: «الذهبي الفم» ← «ذهبي فم» في ref.
الاستخدام: python3 tools/normalize-scripts.py [--check]
"""
import json, glob, os, sys, re

AR = '٠١٢٣٤٥٦٧٨٩'
TBL = str.maketrans(AR, '0123456789')
FATHER_FIX = [('الذهبي الفم', 'ذهبي فم')]


def fix(s):
    if not isinstance(s, str):
        return s
    s = s.translate(TBL)
    for a, b in FATHER_FIX:
        s = s.replace(a, b)
    return s


def walk(d):
    n = 0
    for sec in d.get('sections') or []:
        if 'time' in sec and fix(sec['time']) != sec['time']:
            sec['time'] = fix(sec['time']); n += 1
    for f in d.get('fathers') or []:
        for k in ('ref', 'time', 'section'):
            if k in f and fix(f[k]) != f[k]:
                f[k] = fix(f[k]); n += 1
    return n


def main():
    check = '--check' in sys.argv
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    total = changed = 0
    for p in sorted(glob.glob(os.path.join(root, 'data/scripts/*.json'))):
        d = json.load(open(p, encoding='utf-8'))
        n = walk(d)
        total += 1
        if n:
            changed += 1
            if not check:
                json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
    print('ملفات: %d · اتغيّرت: %d' % (total, changed))


if __name__ == '__main__':
    main()
