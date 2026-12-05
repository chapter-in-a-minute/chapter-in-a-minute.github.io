'use strict';
const $app = document.getElementById('app');
const ar = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const IC = { daily: '/icons/t-taamolat.webp', occ: '/icons/t-occasions.webp', men: '/icons/t-men.webp', women: '/icons/t-women.webp', bible: '/icons/t-chapter.webp', studies: '/icons/t-men.webp' };
const LEVELS = {
  '': { title: 'اعرف', sub: 'نموذج مصغّر من تطبيقات المدخل', cards: [
    { t: 'عظات', s: 'يومية ومناسبات', i: IC.occ, h: '#/sermons' },
    { t: 'دراسات', s: 'شخصيات الكتاب وكتاب مقدس', i: IC.studies, h: '#/studies' }] },
  'sermons': { title: 'عظات', sub: 'يومية ومناسبات', back: '#/', cards: [
    { t: 'يومية', s: 'عظات على قراءات اليوم', i: IC.daily, h: '/aerf2/daily/' },
    { t: 'مناسبات', s: 'الأعياد والمناسبات', i: IC.occ, h: '/aerf2/occasions/' }] },
  'studies': { title: 'دراسات', sub: 'شخصيات وكتاب مقدس', back: '#/', cards: [
    { t: 'شخصيات', s: 'رجال ونساء الكتاب', i: IC.men, h: '#/people' },
    { t: 'كتاب مقدس', s: 'العهد القديم والعهد الجديد', i: IC.bible, h: '/aerf2/bible/' }] },
  'people': { title: 'شخصيات', sub: 'رجال ونساء الكتاب', back: '#/studies', cards: [
    { t: 'رجال', s: 'شخصيات الكتاب من الرجال', i: IC.men, h: '/aerf2/characters/men/' },
    { t: 'نساء', s: 'شخصيات الكتاب من النساء', i: IC.women, h: '/aerf2/characters/women/' }] }
};
function render() {
  const k = (location.hash || '').replace(/^#\/?/, '');
  const L = LEVELS[k] || LEVELS[''];
  $app.innerHTML = `<div class="wrap">
    <header class="top">${L.back ? `<a class="ib" href="${L.back}" aria-label="رجوع">›</a>` : `<img src="/aerf2/icon-192.png" alt="" width="44" height="44">`}<div><h1>${L.title}</h1><p>${L.sub}</p></div></header>
    <div class="grid">${L.cards.map((c, i) => `<a class="card" style="--i:${i}" href="${c.h}"><img src="${c.i}" alt="" width="120" height="120"><span class="nm">${c.t}</span><span class="sd">${c.s}</span></a>`).join('')}</div>
  </div>`;
}
addEventListener('hashchange', render);
render();
