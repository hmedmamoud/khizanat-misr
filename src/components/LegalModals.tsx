'use client';

import React, { useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Scale,
  Mail,
  BookOpen,
  Compass,
  Users,
  AlertTriangle,
} from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="عن خزانة مصر"
        className="thin-scroll relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-stone-200 bg-[#fffdf9] p-6 shadow-2xl sm:p-8 dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
              <Compass className="h-3.5 w-3.5" />
              عن المنصة
            </span>
            <h2 className="font-serif-ar mt-2 text-2xl font-bold text-[#13233a] sm:text-3xl dark:text-amber-50">
              خزانة مصر — المكتبة والفهرس المتخصص
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-stone-700 dark:text-slate-300">
          <p>
            <strong>خزانة مصر</strong> هي مبادرة ثقافية وبحثية عربية مستقلة تهدف إلى بناء{' '}
            <strong>أول مكتبة وفهرس رقمي منظم حصرياً في التاريخ والآثار المصرية</strong> عبر
            مختلف العصور: من عصور ما قبل الأسرات والدول القديمة والوسطى والحديثة، مروراً بالعصر
            اليوناني والروماني والقبطي والإسلامي وحتى التاريخ الحديث.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <div className="mb-1.5 flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-300">
                <BookOpen className="h-4 w-4" />
                القراءة والتحميل المجاني الآمن
              </div>
              <p className="text-xs leading-relaxed text-emerald-950/90 dark:text-emerald-200/90">
                نستضيف ونُتيح للقراءة المباشرة والتحميل الكامل فقط الأعمال الكلاسيكية التي دخلت
                نطاق الملكية العامة والمراجع الأكاديمية المنشورة رسمياً بنظام الوصول المفتوح
                (Open Access).
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
              <div className="mb-1.5 flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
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

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="mb-1.5 flex items-center gap-2 font-bold text-stone-900 dark:text-white">
              <Users className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              دعوة للباحثين وطلبة الدراسات العليا
            </div>
            <p className="text-xs leading-relaxed">
              إذا كنت باحثاً في الآثار أو التاريخ وترغب في إتاحة رسالتك العلمية (ماجستير / دكتوراه)
              أو أبحاثك المحكّمة بصفحة رسمية باسمك داخل «خزانة مصر» لزيادة الاستشهاد العلمي بها،
              يسعدنا تواصلك معنا لإدراجها وتوثيقها.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DmcaModal({ open, onClose }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="سياسة حقوق الملكية الفكرية وطلبات الإزالة"
        className="thin-scroll relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-stone-200 bg-[#fffdf9] p-6 shadow-2xl sm:p-8 dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
              <Scale className="h-3.5 w-3.5" />
              الشفافية والالتزام القانوني
            </span>
            <h2 className="font-serif-ar mt-2 text-2xl font-bold text-[#13233a] sm:text-3xl dark:text-amber-50">
              سياسة حقوق الملكية الفكرية وطلبات الإزالة (DMCA)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-stone-700 dark:text-slate-300">
          <p>
            تلتزم منصة <strong>«خزانة مصر»</strong> التزاماً كاملاً باحترام حقوق المؤلفين والمترجمين
            ودور النشر وفق <strong>قانون حماية حقوق الملكية الفكرية المصري رقم 82 لسنة 2002</strong>{' '}
            والاتفاقيات الدولية ذات الصلة.
          </p>

          <ul className="space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs leading-relaxed dark:border-slate-800 dark:bg-slate-800/50">
            <li>
              <strong>1. الكتب المتاحة للقراءة والتحميل:</strong> تقتصر حصراً على المؤلفات الكلاسيكية
              التي انقضت مدة حمايتها القانونية (الملكية العامة — أكثر من 50 عاماً على وفاة المؤلف
              أو الوثائق الحكومية التاريخية القديمة) أو المراجع المنشورة رسمياً برخصة الوصول المفتوح
              (Open Access) من المؤسسات العلمية (مثل ISAC وIFAO).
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

          <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-4 text-xs dark:border-amber-800/70 dark:bg-amber-950/30">
            <div className="mb-1.5 flex items-center gap-2 font-bold text-amber-950 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              تقديم طلب مراجعة أو إزالة حقوق ملكية
            </div>
            <p className="text-amber-950/90 dark:text-amber-200/90">
              يرجى إرسال رابط صفحة المرجع داخل الموقع وإثبات الصفة القانونية عبر البريد الرسمي
              للمنصة:
            </p>
            <a
              href="mailto:khizanatmisr.rights@gmail.com?subject=DMCA%20Request%20-%20Khizanat%20Misr"
              className="mt-2.5 inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 font-mono text-xs font-bold text-[#13233a] shadow-sm transition-colors hover:bg-amber-100 dark:bg-slate-900 dark:text-amber-300"
              dir="ltr"
            >
              <Mail className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              khizanatmisr.rights@gmail.com
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
