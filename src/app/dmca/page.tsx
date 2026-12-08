import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Mail, Scale } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';

export const metadata: Metadata = {
  title: 'سياسة حقوق الملكية الفكرية وطلبات الإزالة (DMCA)',
  description:
    'التزام منصة خزانة مصر بحقوق الملكية الفكرية وفق القانون المصري رقم 82 لسنة 2002 وآلية تقديم طلبات الإزالة الفورية DMCA.',
  alternates: {
    canonical: '/dmca',
  },
};

export default function DmcaPage() {
  return (
    <div className="min-h-screen bg-[#f7f3ea] text-stone-900 dark:bg-[#0c1320] dark:text-stone-100">
      <header className="border-b border-stone-200/80 bg-[#f7f3ea]/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0c1320]/95">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-amber-500 sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              المكتبة
            </Link>
          </div>
          <Link
            href="/about"
            className="text-xs font-bold text-amber-800 hover:underline dark:text-amber-300"
          >
            عن خزانة مصر
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <article className="rounded-3xl border border-stone-200/90 bg-[#fffdf9] p-6 shadow-xl sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
            <Scale className="h-3.5 w-3.5" />
            الشفافية والالتزام القانوني
          </span>

          <h1 className="font-serif-ar mt-3 text-3xl font-bold text-[#13233a] sm:text-4xl dark:text-amber-50">
            سياسة حقوق الملكية الفكرية وطلبات الإزالة (DMCA)
          </h1>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700 sm:text-base dark:text-slate-300">
            <p>
              تلتزم منصة <strong>«خزانة مصر»</strong> التزاماً كاملاً باحترام حقوق المؤلفين
              والمترجمين ودور النشر وفق{' '}
              <strong>قانون حماية حقوق الملكية الفكرية المصري رقم 82 لسنة 2002</strong> والاتفاقيات
              الدولية ذات الصلة.
            </p>

            <ul className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50 p-5 text-xs leading-relaxed sm:text-sm dark:border-slate-800 dark:bg-slate-800/50">
              <li>
                <strong>1. الكتب المتاحة للقراءة والتحميل:</strong> تقتصر حصراً على المؤلفات
                الكلاسيكية التي انقضت مدة حمايتها القانونية (الملكية العامة — أكثر من 50 عاماً على
                وفاة المؤلف أو الوثائق الحكومية التاريخية القديمة) أو المراجع المنشورة رسمياً برخصة
                الوصول المفتوح (Open Access) من المؤسسات العلمية (مثل ISAC وIFAO).
              </li>
              <li>
                <strong>2. الكتب المعاصرة والرسائل العلمية:</strong> لا تستضيف «خزانة مصر» ولا تتيح
                تحميل أي ملف PDF لكتب حديثة محمية بحقوق النشر؛ وتقتصر الصفحة على العرض الببليوجرافي
                (الفهرسة والتوثيق الأكاديمي) مع الإحالة إلى الناشر أو المتجر الرسمي.
              </li>
              <li>
                <strong>3. الإزالة الفورية عند الطلب (Takedown / DMCA):</strong> إذا كنت صاحب حق
                فكري أو ممثلاً لدار نشر ورأيت أن أي ملف أو غلاف أو بيان يتعارض مع حقوقك، يرجى
                التواصل معنا وسنقوم بمراجعة الطلب وإزالة المادة المعترض عليها خلال{' '}
                <strong>24 إلى 48 ساعة</strong> فور التحقق.
              </li>
            </ul>

            <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-5 text-xs sm:text-sm dark:border-amber-800/70 dark:bg-amber-950/30">
              <div className="mb-2 flex items-center gap-2 font-bold text-amber-950 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                تقديم طلب مراجعة أو إزالة حقوق ملكية
              </div>
              <p className="text-amber-950/90 dark:text-amber-200/90">
                يرجى إرسال رابط صفحة المرجع داخل الموقع وإثبات الصفة القانونية عبر البريد الرسمي
                للمنصة:
              </p>
              <a
                href="mailto:khizanatmisr.rights@gmail.com?subject=DMCA%20Request%20-%20Khizanat%20Misr"
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 font-mono text-xs font-bold text-[#13233a] shadow-sm transition-colors hover:bg-amber-100 dark:bg-slate-900 dark:text-amber-300"
                dir="ltr"
              >
                <Mail className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                khizanatmisr.rights@gmail.com
              </a>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
