import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { checkAdminAccess } from '@/lib/adminAuth';
import { getCatalogSnapshot } from '@/lib/catalog';
import AdminDashboardClient from '@/components/AdminDashboardClient';
import BrandLogo from '@/components/BrandLogo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'لوحة الإدارة | خزانة مصر',
  description: 'إدارة فهرس خزانة مصر وقائمة مراجعة حقوق الملكية الفكرية.',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const access = await checkAdminAccess();

  if (access.status === 'unauthenticated') {
    redirect('/auth?next=/admin');
  }

  if (access.status === 'forbidden') {
    return (
      <div className="min-h-screen bg-[#F7F3EA] text-stone-900 dark:bg-[#0C1320] dark:text-slate-100">
        <div className="mx-auto max-w-lg px-4 py-20 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="font-serif-ar text-2xl font-extrabold text-stone-900 dark:text-slate-100">
            غير مصرح بالدخول (403)
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-slate-400">
            حسابك الحالي (<span dir="ltr">{access.email}</span>) يحمل دور{' '}
            <strong>{access.role}</strong>. لوحة الإدارة مقتصرة على مديري المكتبة فقط ومحمية بسياسات RLS في قاعدة البيانات.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[#13233a] px-5 py-2.5 text-xs font-bold text-amber-50 dark:bg-amber-500 dark:text-slate-950"
            >
              <ArrowRight className="h-4 w-4" />
              العودة إلى المكتبة
            </Link>
            <Link
              href="/auth"
              className="rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-xs font-bold text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              إدارة الحساب
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const catalog = await getCatalogSnapshot({ exposeUpstreamDownloadUrl: true });

  return (
    <div className="min-h-screen bg-[#F7F3EA] text-stone-900 dark:bg-[#0C1320] dark:text-slate-100">
      <header className="border-b border-stone-200/80 bg-[#F7F3EA]/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0C1320]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-xs font-bold text-stone-700 transition-colors hover:text-amber-800 sm:inline-flex dark:text-slate-300 dark:hover:text-amber-400"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              الواجهة
            </Link>
          </div>
          <Link
            href="/auth"
            className="text-xs font-semibold text-stone-500 hover:text-amber-800 dark:text-slate-400"
          >
            حسابي / تسجيل الخروج
          </Link>
        </div>
      </header>

      <AdminDashboardClient
        adminEmail={access.email}
        adminName={access.displayName}
        books={catalog.books}
        departments={catalog.departments}
        eras={catalog.eras}
      />
    </div>
  );
}
