# الدفعة ١ — كوربس معاد تقطيعه (٣٦٠ صفحة)

- `corpus-next/<code>-<chapter>.json` — صفحة واحدة لكل إصحاح: `segments[]` فيها `title` · `a`/`b` (المدى) · `text` (حرفي من المصدر) · `subs[]` (تسميات فرعية: الآية/ع) · `marker` (explicit أو toc) · `verified`. وفوقها `toc` (فهرس المصدر) و`intro` و`gates`.
- `diff-report.csv` — لكل عنصر عنده `where`: اليوم · رقم العظة · رقم العنصر · `ref` · `where` القديم · `where` الجديد · الحالة (`identical` / `range_only` / `title_only` / `range_and_title` / `unmatched`) · الأب · أول ٨٠ حرف من الاقتباس.
- `batch1-report-0-360.json` — تغطية كل صفحة ومقاطعها بلا عنوان وآياتها غير المغطاة.
- `_batch1-stats.json` — الإجماليات.

المصدر: صفحات القمص تادرس يعقوب ملطي على coptic-treasures (رابط كل صفحة في `source_url`). النص مقتبس حرفيًا، مفيش أي كتابة.
