import fs from 'node:fs';
import crypto from 'node:crypto';
const fixes=JSON.parse(fs.readFileSync(new URL('./tafsir-source-restorations.json',import.meta.url),'utf8'));
export function restoreVerifiedTafsir(payload) {
  const repair = chapter => {
    if (!chapter || !Array.isArray(chapter.sections)) return chapter;
    return {...chapter, sections:chapter.sections.map(section=>{
      if (typeof section?.t!=='string') return section;
      const sha=crypto.createHash('sha256').update(section.t).digest('hex');
      const fix=fixes[sha];
      return fix ? {...section,t:section.t+fix.append} : section;
    })};
  };
  return Array.isArray(payload) ? payload.map(repair) : repair(payload);
}
