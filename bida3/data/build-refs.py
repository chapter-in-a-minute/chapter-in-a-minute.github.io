#!/usr/bin/env python3
# يولّد refs.json (خريطة «أي بند بيستشهد بإصحاح إيه») من نسخة bida3-data.
# شغّله بعد تحديث النسخة: python3 build-refs.py   (من جوّه مجلد chapter/bida3-data)
import json, glob, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
alias = {'mat':'متى','mar':'مرقس','luk':'لوقا','joh':'يوحنا','act':'أعمال','rom':'رومية','co1':'1 كورنثوس','co2':'2 كورنثوس','gal':'غلاطية','eph':'أفسس','php':'فيلبي','col':'كولوسي','th1':'1 تسالونيكي','th2':'2 تسالونيكي','ti1':'1 تيموثاوس','ti2':'2 تيموثاوس','tit':'تيطس','phm':'فليمون','heb':'عبرانيين','jas':'يعقوب','pe1':'1 بطرس','pe2':'2 بطرس','jn1':'1 يوحنا','jn2':'2 يوحنا','jn3':'3 يوحنا','jud':'يهوذا','rev':'رؤيا','gen':'تكوين','exo':'خروج','lev':'لاويين','num':'عدد','de':'تثنية','jo':'يشوع','jdg':'قضاة','rut':'راعوث','sa1':'1 صموئيل','sa2':'2 صموئيل','ki1':'1 ملوك','ki2':'2 ملوك','chr1':'1 أخبار','chr2':'2 أخبار','ezr':'عزرا','neh':'نحميا','est':'أستير','job':'أيوب','psa':'مزمور','pro':'أمثال','ecc':'جامعة','sng':'نشيد الأناشيد','wisdom':'الحكمة','sir':'يشوع بن سيراخ','isa':'إشعياء','jer':'إرميا','lam':'مراثي','bar':'باروخ','ezk':'حزقيال','dan':'دانيال','hos':'هوشع','jol':'يوئيل','amo':'عاموس','oba':'عوبديا','jon':'يونان','mic':'ميخا','nah':'ناحوم','hab':'حبقوق','zep':'صفنيا','hag':'حجاي','zec':'زكريا','mal':'ملاخي','tob':'طوبيا','jdt':'يهوديت','mac1':'1 المكابيين','mac2':'2 المكابيين'}
byname = {v: k for k, v in alias.items()}
RX = re.compile(r'^(.+?)\s+(\d+)\s*:\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*$')
items = {}
for f in sorted(glob.glob(os.path.join(HERE, 'items', '*.json'))):
    d = json.load(open(f, encoding='utf-8')); vs = []
    for s in d.get('sections', []):
        if s.get('id') not in ('verses', 'scripture'): continue   # ٣١ ديسمبر ٢٠٢٦: البنود الجديدة بتحط الآيات في قسم 'scripture' — كانت متسايبة بلا ربط
        for t in s.get('tiles', []):
            for v in (t.get('verses') or []):
                m = RX.match(str(v.get('ref', '')).strip())
                if not m: continue
                bid = byname.get(m.group(1).strip())
                if not bid: continue
                vs.append({'b': bid, 'c': int(m.group(2)), 'v1': int(m.group(3)), 'v2': int(m.group(4) or m.group(3)), 'label': v['ref'].strip()})
    items[d['id']] = {'topic': d.get('topic'), 'branch': d.get('branch'), 'verses': vs}
by = {}
for iid, info in items.items():
    for v in info['verses']:
        k = '%s.%d' % (v['b'], v['c']); by.setdefault(k, [])
        if iid not in by[k]: by[k].append(iid)
build = json.load(open(os.path.join(HERE, 'index.json'), encoding='utf-8'))['build']
json.dump({'build': build, 'items': items, 'byChapter': by}, open(os.path.join(HERE, 'refs.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('refs: %d items, %d chapters, %d verses' % (len(items), len(by), sum(len(v['verses']) for v in items.values())))
