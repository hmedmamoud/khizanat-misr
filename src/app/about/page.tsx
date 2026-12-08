import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, Compass, Mail, ShieldCheck, UserCheck, Users, Youtube } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';

export const metadata: Metadata = {
  title: 'عن خزانة مصر',
  description:
    'خزانة مصر هي مبادرة ثقافية وبحثية عربية مستقلة لبناء أول مكتبة وفهرس رقمي متخصص في التاريخ والآثار المصرية عبر العصور.',
  alternates: {
    canonical: '/about',
  },
};

export default function AboutPage() {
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
            href="/dmca"
            className="text-xs font-bold text-emerald-800 hover:underline dark:text-emerald-300"
          >
            سياسة الحقوق وDMCA
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <article className="rounded-3xl border border-stone-200/90 bg-[#fffdf9] p-6 shadow-xl sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
            <Compass className="h-3.5 w-3.5" />
            عن المنصة
          </span>

          <h1 className="font-serif-ar mt-3 text-3xl font-bold text-[#13233a] sm:text-4xl dark:text-amber-50">
            خزانة مصر — المكتبة والفهرس المتخصص
          </h1>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700 sm:text-base dark:text-slate-300">
            <p>
              <strong>خزانة مصر</strong> هي مبادرة ثقافية وبحثية عربية مستقلة تهدف إلى بناء{' '}
              <strong>أول مكتبة وفهرس رقمي منظم حصرياً في التاريخ والآثار المصرية</strong> عبر
              مختلف العصور: من عصور ما قبل الأسرات والدول القديمة والوسطى والحديثة، مروراً بالعصر
              اليوناني والروماني والقبطي والإسلامي وحتى التاريخ الحديث.
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div className="mb-2 flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-300">
                  <BookOpen className="h-4 w-4" />
                  القراءة والتحميل المجاني الآمن
                </div>
                <p className="text-xs leading-relaxed text-emerald-950/90 dark:text-emerald-200/90">
                  نستضيف ونُتيح للقراءة المباشرة والتحميل الكامل فقط الأعمال الكلاسيكية التي دخلت
                  نطاق الملكية العامة والمراجع الأكاديمية المنشورة رسمياً بنظام الوصول المفتوح
                  (Open Access).
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
                <div className="mb-2 flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
                  <ShieldCheck className="h-4 w-4" />
                  فهرس الكتب الحديثة والرسائل
                </div>
                <p className="text-xs leading-relaxed text-amber-950/90 dark:text-amber-200/90">
                  للكتب المعاصرة المحمية بحقوق النشر، نكتفي بعرض بطاقة فهرسة علمية متكاملة مع
                  أداة التوثيق الأكاديمي الجاهز (عربي / APA / Chicago) ورابط للوصول للنسخة
                  الرسمية دون استضافة أي ملف محمي.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-300/70 bg-amber-50/60 p-5 dark:border-amber-800/60 dark:bg-amber-950/25">
              <div className="mb-2 flex items-center gap-2 font-bold text-[#13233a] dark:text-amber-300">
                <UserCheck className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                عن المؤسس والمشروع
              </div>
              <p className="text-xs leading-relaxed text-stone-700 sm:text-sm dark:text-slate-300">
                <strong>خزانة مصر</strong> مبادرة من إعداد وتطوير{' '}
                <strong>أحمد محمود عبد الشافي</strong> (باحث وخريج آثار مصرية)، وتأتي ضمن مشروع{' '}
                <strong>«حكايات مصر القديمة»</strong> لتيسير الوصول المنهجي والآمن إلى مراجع
                التاريخ والآثار المصرية للباحثين والطلاب ومحبي الحضارة المصرية.
              </p>
              <div className="mt-3.5 flex flex-wrap items-center gap-3">
                <a
                  href="https://www.youtube.com/@ancientegypttales"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-red-700"
                >
                  <Youtube className="h-4 w-4" />
                  قناة حكايات مصر القديمة على يوتيوب
                </a>
                <a
                  href="mailto:khizanatmisr.rights@gmail.com"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-800 transition-colors hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Mail className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  <span dir="ltr">khizanatmisr.rights@gmail.com</span>
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="mb-2 flex items-center gap-2 font-bold text-stone-900 dark:text-white">
                <Users className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                دعوة للباحثين وطلبة الدراسات العليا
              </div>
              <p className="text-xs leading-relaxed">
                إذا كنت باحثاً في الآثار أو التاريخ وترغب في إتاحة رسالتك العلمية (ماجستير /
                دكتوراه) أو أبحاثك المحكّمة بصفحة رسمية باسمك داخل «خزانة مصر» لزيادة الاستشهاد
                العلمي بها، يسعدنا تواصلك معنا لإدراجها وتوثيقها.
              </p>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
