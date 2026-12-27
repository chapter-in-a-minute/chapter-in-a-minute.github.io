# workflows-disabled

الملفات التلاتة دي (`build-light.yml` · `hotfix-wheel.yml` · `sermons-daily.yml`) كانت في `.github/workflows/` واتشالت بالغلط في كوميت فارغ (`1595622`).

اترجعت هنا بنفس الأسماء **وبنفس المحتوى بالبايت** (البصمات مطابقة للأصل في الكوميت `e319052`)، لأن GitHub بيرفض أي توكن من غير `workflow` scope يكتب ملفات تحت `.github/workflows/`.

الموقع مش بيعتمد عليهم: دول جوبز توليد بيانات بتشتغل يدوي (`workflow_dispatch`) أو لما سكربت معيّن يتغيّر، ومش هما اللي بينشروا Pages.

**للتفعيل:** انقل الملفات تلاتة لمجلد `.github/workflows/` من واجهة GitHub، أو بتوكن فيه `workflow` scope.
