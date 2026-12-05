import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import AuthForm from '@/components/AuthForm';
import type { UserRole } from '@/types/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'حساب القارئ | خزانة مصر',
  description: 'تسجيل الدخول الاختياري لمزامنة رفك الخاص في مكتبة خزانة مصر الرقمية.',
  robots: { index: false, follow: false },
};

interface AuthPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const params = await searchParams;
  const rawNext = params.next ?? '/';
  const nextPath = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let currentUser: {
    email: string;
    displayName: string | null;
    role: UserRole;
  } | null = null;

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name, role')
      .eq('id', user.id)
      .maybeSingle();

    currentUser = {
      email: user.email ?? '',
      displayName: (profile?.display_name as string | null) ?? null,
      role: (profile?.role as UserRole) ?? 'reader',
    };
  }

  return (
    <div className="min-h-screen bg-[#F7F3EA] text-stone-900 dark:bg-[#0C1320] dark:text-slate-100">
      <header className="border-b border-stone-200/80 bg-[#F7F3EA]/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0C1320]/90">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-stone-700 transition-colors hover:text-amber-800 dark:text-slate-300 dark:hover:text-amber-400"
          >
            <ArrowRight className="h-4 w-4" />
            العودة إلى خزانة مصر
          </Link>
          <span className="font-serif-ar text-sm font-bold text-[#13233a] dark:text-amber-400">
            خزانة مصر
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <div className="mb-6 text-center">
          <h1 className="font-serif-ar text-2xl font-extrabold text-stone-900 dark:text-slate-100">
            حساب القارئ ومزامنة الرف
          </h1>
          <p className="mt-1.5 text-xs text-stone-500 dark:text-slate-400">
            خزانة مصر — المكتبة الرقمية لعلم المصريات والآثار
          </p>
        </div>

        <AuthForm
          nextPath={nextPath}
          initialError={params.error}
          currentUser={currentUser}
        />
      </main>
    </div>
  );
}
