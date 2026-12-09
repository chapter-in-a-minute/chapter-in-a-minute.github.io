# بناء «افهم النفسية»

- `data/content.json` هو مصدر المحتوى الوحيد. اتولّد مرة واحدة من الباندل القديم
  (`build/extract-content.js`) بنفس النصوص حرفياً، ومن ساعتها أي تعديل في المحتوى
  يتم في `content.json` مش في الكود.
- `build/build-pages.js` بيولّد `index.html` وصفحات `sec/*.html` من `content.json`.
- إعادة البناء: `node build/build-pages.js`
- إعادة الاستخراج من الباندل القديم (لو احتاج): `BUNDLE=/path/index-*.js node build/extract-content.js`
  (الباندل نفسه اتشال من الريبو بعد النقل).
- `build/fingerprint.json` بصمة نص لكل قسم، للمقارنة قبل/بعد.
