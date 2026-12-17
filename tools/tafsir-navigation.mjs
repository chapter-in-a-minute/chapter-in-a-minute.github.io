/* Only remove whole navigation UI lines. Keep bare verse numbers, book headings,
 * citations, attribution, and ambiguous ellipses. Return exact removals for review. */
const corinthFooter = /^\(اقرأ إصحاح [0-9٠-٩]+ من رسالة كورنثوس (الأولى|الثانية)\) (?:تفسير كورنثوس \1 [0-9٠-٩]+|مقدمة رسالة كورنثوس \1)$/u;
const publisherPrompt = /^(?:(?:انظر|طالع) كتب أخرى للمؤلف هنا في موقع الأنبا تكلا هيمانوت\.|وستجد تفاسير أخرى هنا في موقع الأنبا تكلا هيمانوت لمؤلفين آخرين\.|لم يُعَلِّق الكاتِب على هذا النص\. اضغط هنا لقراءة تفاسير أخرى لهذا الأصحاح إن أردت هنا في موقع الأنبا تكلا هيمانوت\.)$/u;
const arrowFooter = /^(?:←\s*)/u;
const illustrationCredit = /(?:Acts|Luke|The Gospels), Bible illustrations by James Padgett \(1931-2009\), published by Sweet Media/gu;
const footer = s => corinthFooter.test(s) || (arrowFooter.test(s) && publisherPrompt.test(s.replace(arrowFooter,'')));
export function auditNavigation(s) {
  if (!s || typeof s.t !== 'string') return {value:s, removed:[]};
  const picked=[], input=s.t.split('\n');
  const lines=input.filter(line=>{
    if (!footer(line.trim())) return true;
    picked.push({kind:'navigation',text:line}); return false;
  });
  let t=lines.join('\n');
  if (/image(?:s set|\s*\(\d+\))/i.test(t)) {
    t=t.replace(illustrationCredit,(text)=>{picked.push({kind:'image credit',text});return '';});
  }
  if (!picked.length) return {value:s,removed:picked};
  /* Empty only if an entire section was UI chrome. Do not create blank text. */
  t=t.replace(/^\s*\n|\n\s*$/gu,'').trimEnd();
  return {value:t.trim() ? {...s,t} : null, removed:picked};
}
function chapter(ch) {
  if (!ch || !Array.isArray(ch.sections)) return ch;
  const sections=ch.sections.map(s=>auditNavigation(s).value).filter(s=>s!==null);
  return {...ch,sections};
}
export function cleanTafsirNavigation(payload) {
  return Array.isArray(payload) ? payload.map(chapter) : chapter(payload);
}
