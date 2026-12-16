#!/usr/bin/env python3
"""check-tafsir.py — فحص ملفات التفسير الكامل قبل دخولها الشجرة.
 1) صفر أقسام نصها فاضي (t).
 2) صفر عناوين (h) فيها breadcrumb أو اسم سلسلة أو «تفسير سفر».
 3) صفر سطور تنقّل أو أثر موقع (St-Takla.org Image / روابط / السابق-التالي / الفهرس) جوه النص.
الاستخدام: python3 tools/check-tafsir.py [--dir chapter/data] [--quiet]
كود الخروج 1 لو فيه ملف فاشل.
"""
import argparse, glob, json, os, sys

# breadcrumb حقيقي: اسم الموقع أو «تفسير سفر …» أو «سلسلة تفسير» — مش أي كلمة «سلسلة» في عنوان شرح
BAD_H = ['تفسير سفر', 'الأنبا تكلا', 'st-takla', 'St-Takla', 'سلسلة تفسير', 'الرئيسية']
import re
# أثر الموقع أو سطر تنقّل — سطر سطر، والسطر لازم يكون كله تنقّل مش جملة شرح فيها الكلمة
NAV_LINE = re.compile(r'^\s*(?:[\[<(\-–—•*]\s*)?(?:السابق|التالي|الصفحة السابقة|الصفحة التالية|الفهرس|فهرس|رجوع|عودة|أعلى الصفحة|الرئيسية|اضغط هنا|next|prev|previous|back|home|index)[\s:：\]>)•\-–—]*$', re.I)
SITE_MARK = ['st-takla', 'takla.org', 'القراءات اليومية', 'تقصير الرابط',
             'tak.la', 'تفاسير أصحاحات', 'Copy Copied']
# سطر فاصل: ٣ رموز أو أكتر من _ - — = ~ * · ومفيهوش أي حرف أو رقم
SEP_LINE = re.compile(r'^\s*[_\-\u2014=~*\u00b7]{3,}\s*$')
# فوتر الموقع: سطر فيه قائمة من ٤ عناصر أو أكتر مفصولة بـ |
PIPE_FOOTER = re.compile(r'^\s*[^|]+(?:\|[^|]+){3,}\s*$')

def check_file(path):
    try:
        d = json.load(open(path, encoding='utf-8'))
    except Exception as e:
        return ['ملف مش JSON: %s' % e]
    if not isinstance(d, list):
        return ['شكله مش مصفوفة']
    errs = []; empty_t = bad_h = bad_t = 0; samples = []
    for c in d:
        for s in (c.get('sections') or []):
            t = str(s.get('t') or '').strip(); h = str(s.get('h') or '').strip()
            if not t: empty_t += 1
            if h and any(k in h for k in BAD_H):
                bad_h += 1; samples.append('h: ' + h[:40])
            for ln in t.split('\n'):
                l = ln.strip()
                if not l: continue
                if any(k.lower() in l.lower() for k in SITE_MARK) or NAV_LINE.match(l) or PIPE_FOOTER.match(l) or SEP_LINE.match(l):
                    bad_t += 1; samples.append('t: ' + l[:50]); break
    if empty_t: errs.append('أقسام فاضية: %d' % empty_t)
    if bad_h: errs.append('عناوين breadcrumb: %d' % bad_h)
    if bad_t: errs.append('سطور تنقّل/أثر موقع: %d' % bad_t)
    if errs and samples: errs.append('مثال: ' + samples[0][:80])
    return errs

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default='chapter/data')
    ap.add_argument('--quiet', action='store_true')
    a = ap.parse_args()
    files = sorted(glob.glob(os.path.join(a.dir, 'tafsir-*.json')))
    bad = 0
    for f in files:
        errs = check_file(f); name = os.path.basename(f)
        if errs:
            bad += 1; print('❌ %s — %s' % (name, ' · '.join(errs)))
        elif not a.quiet:
            print('✅ %s' % name)
    print('--- %d ملف · %d فاشل' % (len(files), bad))
    return 1 if bad else 0

if __name__ == '__main__':
    sys.exit(main())
