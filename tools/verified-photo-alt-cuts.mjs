import fs from 'node:fs';
import crypto from 'node:crypto';
const { edits } = JSON.parse(fs.readFileSync(new URL('./verified-photo-alt-cuts.json',import.meta.url),'utf8'));
const caption = /(?:St[-. ]+Takla\.org\s*Image\s*[:：]|صورة\s+في\s+موقع\s+(?:الأنبا|الانبا)\s+تكلا)/iu;
const bodyFields = new Set(['reply','body','text','p','q','quote','t']);
const digest = text => crypto.createHash('sha256').update(text).digest('hex');
export function cleanVerifiedPhotoCaptions(data, name) {
  function visit(val, path) {
    if (Array.isArray(val)) {
      return val.flatMap((x,i)=>{
        const changed=visit(x,[...path,i]);
        if (path.at(-1)==='tafseer' && typeof x?.text==='string' && x.text.trim() && changed.text==='') return [];
        return [changed];
      });
    }
    if (val && typeof val==='object') return Object.fromEntries(Object.entries(val).map(([key,v])=>[key,visit(v,[...path,key])]));
    if (typeof val!=='string' || !bodyFields.has(path.at(-1)) || !caption.test(val)) return val;
    const row=edits[digest(val)];
    if (!row) throw new Error(`Unreviewed image caption, not removed: ${name}:${path.join('/')}`);
    let next=val;
    for (const [start,end] of [...row.cuts].reverse()) {
      if (start<0 || start>=end || end>next.length || !caption.test(next.slice(start,end))) throw new Error(`Invalid verified caption span: ${name}:${path.join('/')}`);
      const left=next.slice(0,start), right=next.slice(end);
      next=left+(left.endsWith(' ') && right.startsWith(' ') ? right.slice(1) : right);
    }
    next=next.trim();
    if (caption.test(next)) throw new Error(`Remaining unreviewed caption: ${name}:${path.join('/')}`);
    return next;
  }
  return visit(data,[]);
}
