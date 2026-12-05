import React from 'react';
import { X, FolderCheck, ShieldCheck, ShieldAlert, Sparkles, Database } from 'lucide-react';
import booksData from '../data/books.json';
import { DEPARTMENTS } from '../data/taxonomy';

export default function LibraryAuditModal({ open, onClose }) {
  if (!open) return null;

  const totalSafeBooks = booksData.length;
  const totalSafePages = booksData.reduce((s, b) => s + (b.pages || 0), 0);
  const totalSafeMB = booksData.reduce((s, b) => s + (b.sizeMB || 0), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="thin-scroll relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-stone-200 bg-[#fffdf9] p-6 sm:p-8 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              تقرير التصفية القانونية الموثّق بنسبة 100% (صفر كتب مجهولة)
            </span>
            <h2 className="font-serif-ar mt-2 text-2xl font-bold text-stone-900 dark:text-white">
              من 1,161 ملفاً في مكتبتك إلى 41 كتاباً آمناً للنشر الفوري
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {totalSafeBooks}
            </div>
            <div className="mt-1 text-xs text-emerald-900 dark:text-emerald-300">
              كتاباً آمناً معروضاً الآن
            </div>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-center dark:border-slate-800 dark:bg-slate-800/60">
            <div className="text-2xl font-extrabold text-[#13233a] dark:text-amber-400">
              {totalSafePages.toLocaleString('en-US')}
            </div>
            <div className="mt-1 text-xs text-stone-600 dark:text-slate-400">إجمالي الصفحات</div>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-center dark:border-slate-800 dark:bg-slate-800/60">
            <div className="text-2xl font-extrabold text-[#13233a] dark:text-amber-400">
              {(totalSafeMB / 1024).toFixed(2)} GB
            </div>
            <div className="mt-1 text-xs text-stone-600 dark:text-slate-400">
              حجم الـ 41 كتاباً ($0 استضافة)
            </div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-center dark:border-amber-900/60 dark:bg-amber-950/30">
            <div className="text-2xl font-extrabold text-amber-800 dark:text-amber-300">
              192
            </div>
            <div className="mt-1 text-xs text-amber-900 dark:text-amber-200">
              إجمالي الكتب الحقيقية المصفاة
            </div>
          </div>
        </div>

        {/* Legal Breakdown of all 192 Real Books */}
        <div className="mt-6 rounded-2xl border border-stone-200 bg-stone-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
            <Database className="h-4 w-4 text-amber-700 dark:text-amber-400" />
            توزيع الـ 192 كتاباً حقيقياً بعد الفحص البصري الكامل
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-white p-3 border border-emerald-200 dark:bg-slate-900 dark:border-emerald-900/60">
              <span className="font-bold text-emerald-800 dark:text-emerald-300">
                🟢 ملكية عامة 100% + مفتوح رسمياً (منشور هنا)
              </span>
              <span className="font-extrabold text-emerald-700 dark:text-emerald-400">41</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white p-3 border border-amber-200 dark:bg-slate-900 dark:border-amber-900/60">
              <span className="font-bold text-amber-800 dark:text-amber-300">
                🟢⚠️ أصل قديم — يلزم تحقق وفاة المترجم
              </span>
              <span className="font-extrabold text-amber-700 dark:text-amber-400">12</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white p-3 border border-sky-200 dark:bg-slate-900 dark:border-sky-900/60">
              <span className="font-bold text-sky-800 dark:text-sky-300">
                🔵 رسائل ماجستير ودكتوراه + جمعيات (بعد إذن الباحث)
              </span>
              <span className="font-extrabold text-sky-700 dark:text-sky-400">14</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white p-3 border border-rose-200 dark:bg-slate-900 dark:border-rose-900/60">
              <span className="font-bold text-rose-800 dark:text-rose-300">
                🔴 محمي بحقوق النشر (فهرسة وتوثيق فقط — بدون PDF)
              </span>
              <span className="font-extrabold text-rose-700 dark:text-rose-400">125</span>
            </div>
          </div>
        </div>

        {/* Breakdown of the 41 Live Books per Department */}
        <div className="mt-6">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
            <FolderCheck className="h-4 w-4 text-amber-700 dark:text-amber-400" />
            توزيع الـ 41 كتاباً المنشورة بأمان على الأقسام الثمانية
          </h3>
          <div className="space-y-2">
            {DEPARTMENTS.map((dept) => {
              const liveCnt = booksData.filter((b) => b.departmentId === dept.id).length;
              const pct = Math.round((liveCnt / totalSafeBooks) * 100);
              return (
                <div
                  key={dept.id}
                  className="rounded-xl border border-stone-200/80 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-stone-800 dark:text-slate-200">
                      {dept.code} — {dept.name}
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {liveCnt} كتاب منشور الآن
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-emerald-600 to-[#13233a] dark:from-emerald-400 dark:to-amber-500"
                      style={{ width: `${Math.max(pct, 4)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs leading-relaxed text-stone-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold text-stone-900 dark:text-white">
              <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              تم استبعاد 596 ملفاً غير صالح تلقائياً
            </div>
            شمل الاستبعاد: التقارير القصيرة، شرائح PowerPoint، الدفاتر المكتوبة بخط اليد،
            المقررات الجامعية المحتوية على أرقام قومية لطلاب، الروايات، والنسخ المكررة.
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold">
              <Sparkles className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              جاهز للنشر الحقيقي على الإنترنت!
            </div>
            حجم الـ 41 كتاباً الكاملة هو <strong>0.69 GB فقط</strong> (أقل من 7% من الخطة
            المجانية لـ Cloudflare R2) — ويمكن التوسع بإضافة أجزاء سليم حسن الناقصة ومراجع
            الملكية العامة المفتوحة.
          </div>
        </div>
      </div>
    </div>
  );
}
