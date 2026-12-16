#!/usr/bin/env python3
"""merge-by-n.py — دمج إصحاحات بصيغة مصدر التطبيق (n · t · g · v · pts · p · secs ...)
أو صيغة كائن مفاتيحه أسماء سفار. بيستبدل الحقول الموجودة في الملف بس، ومايمسحش غيرها.
  python3 tools/merge-by-n.py --root . --file X.json [--book jer] [--dry-run]
"""
import argparse, json, os, re, sys

EN2ID = {
 'genesis':'gen','exodus':'exo','leviticus':'lev','numbers':'num','deuteronomy':'de','joshua':'jo',
 'judges':'jdg','ruth':'rut','1samuel':'sa1','2samuel':'sa2','1kings':'ki1','2kings':'ki2',
 '1chronicles':'chr1','2chronicles':'chr2','ezra':'ezr','nehemiah':'neh','esther':'est','job':'job',
 'psalms':'psa','psalm':'psa','proverbs':'pro','ecclesiastes':'ecc','songofsongs':'sng',
 'isaiah':'isa','jeremiah':'jer','lamentations':'lam','ezekiel':'ezk','daniel':'dan','hosea':'hos',
 'joel':'jol','amos':'amo','obadiah':'oba','jonah':'jon','micah':'mic','nahum':'nah','habakkuk':'hab',
 'zephaniah':'zep','haggai':'hag','zechariah':'zec','malachi':'mal','matthew':'mat','mark':'mar',
 'luke':'luk','john':'joh','acts':'act','romans':'rom','1corinthians':'co1','2corinthians':'co2',
 'galatians':'gal','ephesians':'eph','philippians':'php','colossians':'col','1thessalonians':'th1',
 '2thessalonians':'th2','1timothy':'ti1','2timothy':'ti2','titus':'tit','philemon':'phm',
 'hebrews':'heb','james':'jas','1peter':'pe1','2peter':'pe2','1john':'jn1','2john':'jn2','3john':'jn3',
 'jude':'jud','revelation':'rev','tobit':'tob','judith':'jdt','sirach':'sir','wisdom':'wisdom',
 'baruch':'bar','1maccabees':'mac1','2maccabees':'mac2',
}

def num(x):
    AR='٠١٢٣٤٥٦٧٨٩'
    s=''.join(str(AR.index(c)) if c in AR else c for c in str(x)).strip()
    return int(s) if re.fullmatch(r'[0-9]+', s) else None

def resolve(hint, byid, override):
    if override: hint=override
    if not hint: return None
    h=str(hint).strip().lower().replace(' ','').replace('_','').replace('-','')
    if h in byid: return byid[h]
    ALIAS={'wis':'wisdom','sir':'sir','wisdom':'wisdom','jdt':'jdt','tob':'tob','bar':'bar','mac1':'mac1','mac2':'mac2'}
    if h in ALIAS and ALIAS[h] in byid: return byid[ALIAS[h]]
    if h in EN2ID and EN2ID[h] in byid: return byid[EN2ID[h]]
    return None

def items(d):
    if isinstance(d,list):
        return [(c.get('book_id') or c.get('book') or c.get('book_name'), c) for c in d if isinstance(c,dict)]
    if isinstance(d,dict):
        if isinstance(d.get('chapters'),list):
            hint=d.get('book_id') or d.get('book') or d.get('book_name')
            return [(hint,c) for c in d['chapters'] if isinstance(c,dict)]
        out=[]
        for k,v in d.items():
            if isinstance(v,list):
                for c in v:
                    if isinstance(c,dict): out.append((k,c))
        return out
    return []

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',required=True); ap.add_argument('--file',required=True)
    ap.add_argument('--book'); ap.add_argument('--only'); ap.add_argument('--chapters'); ap.add_argument('--dry-run',action='store_true')
    a=ap.parse_args()
    data=json.load(open(a.file,encoding='utf-8'))
    base=os.path.basename(a.file).split('-')[0].split('.')[0]
    bi=json.load(open(os.path.join(a.root,'chapter','books-index.json'),encoding='utf-8'))
    books=bi if isinstance(bi,list) else bi.get('books',[])
    byid={b['id'].lower():b for b in books}
    only=set(x.strip() for x in a.only.split(',')) if a.only else None
    allow=set()
    if a.chapters:
        for part in a.chapters.split(','):
            part=part.strip()
            if '-' in part:
                lo,hi=part.split('-'); allow.update(range(int(lo),int(hi)+1))
            elif part: allow.add(int(part))
    cache={}; done={}; skipped=[]
    for hint,c in items(data):
        b=resolve(hint or base,byid,a.book)
        if b is None: skipped.append(('?',hint)); continue
        fid=b['id']
        if fid not in cache:
            p=os.path.join(a.root,'chapter','data',b['file'])
            cache[fid]=(p,json.load(open(p,encoding='utf-8')))
        p,book=cache[fid]
        chs=book['chapters'] if isinstance(book,dict) and 'chapters' in book else book
        if isinstance(chs,dict): chs=list(chs.values())
        n=num(c.get('n') if c.get('n') is not None else c.get('chapter'))
        if allow and n not in allow: continue
        wantk=c.get('k')
        if wantk is not None:
            tgt=next((x for x in chs if isinstance(x,dict) and str(x.get('k'))==str(wantk)),None)
        else:
            tgt=next((x for x in chs if isinstance(x,dict) and num(x.get('n'))==n and not x.get('k')),None) or next((x for x in chs if isinstance(x,dict) and num(x.get('n'))==n),None)
        if tgt is None: skipped.append((fid,n)); continue
        add=c.get('add')
        if isinstance(add,list) and add:
            cur=tgt.get('tafseer') or []
            seen={ (x.get('text') or '') for x in cur if isinstance(x,dict) }
            added=0
            for x in add:
                if isinstance(x,dict) and (x.get('text') or '') not in seen:
                    cur.append(x); added+=1
            tgt['tafseer']=cur
            done[fid]=done.get(fid,0)+1
            print('✅ %s %s — tafseer +%d (إضافة)' % (fid,n,added))
            continue
        changed=[]
        for k,v in c.items():
            if k in ('n','chapter','book_id','book','book_name') or v is None: continue
            if only and k not in only: continue
            if k in ('p','pts','v') and not isinstance(v,list):
                print('  ⚠️ تجاهلت %s: %s مش مصفوفة' % (k,type(v).__name__)); continue
            if k=='p' and not all(isinstance(x,dict) and {'a','b','t'}<=set(x) for x in v):
                print('  ⚠️ تجاهلت p: شكلها مش a/b/t'); continue
            tgt[k]=v; changed.append(k)
        done[fid]=done.get(fid,0)+1
        print('✅ %s %s — %s' % (fid,n,','.join(sorted(set(changed)))))
    if not a.dry_run:
        for fid,(p,book) in cache.items():
            json.dump(book,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
            print('اتكتب: %s' % p)
    print('--- ملفات: %d · إصحاحات: %d · متخطّى: %d' % (len(cache),sum(done.values()),len(skipped)))
    for s in skipped[:20]: print('  متخطّى: %s %s' % s)
    return 0

if __name__=='__main__':
    sys.exit(main())
