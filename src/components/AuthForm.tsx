'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LogIn, UserPlus, LogOut, ShieldCheck, ArrowRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import type { UserRole } from '@/types/catalog';

interface AuthFormProps {
  nextPath: string;
  initialError?: string;
  currentUser: {
    email: string;
    displayName: string | null;
    role: UserRole;
  } | null;
}

export default function AuthForm({ nextPath, initialError, currentUser }: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    initialError === 'auth_callback_failed'
      ? 'تعذّر إتمام التحقق من الجلسة. يُرجى المحاولة مجدداً.'
      : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const supabase = createBrowserSupabaseClient();

      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg('بيانات الدخول غير صحيحة أو الحساب غير مفعّل بعد.');
          return;
        }
        router.push(nextPath);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
            data: {
              display_name: displayName.trim() || undefined,
            },
          },
        });
        if (error) {
          setErrorMsg(error.message || 'تعذّر إنشاء الحساب. تأكد من صحة البريد الإلكتروني وكلمة المرور (6 أحرف على الأقل).');
          return;
        }
        if (data.session) {
          router.push(nextPath);
          router.refresh();
        } else {
          setSuccessMsg(
            'تم إنشاء الحساب بنجاح! تفقد بريدك الإلكتروني لتأكيد الحساب ثم قم بتسجيل الدخول.'
          );
        }
      }
    } catch {
      setErrorMsg('حدث خطأ غير متوقع أثناء الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
      router.push('/');
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  if (currentUser) {
    return (
      <div className="rounded-3xl border border-stone-200/90 bg-[#FFFDF9] p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-serif-ar text-xl font-bold text-stone-900 dark:text-slate-100">
              أهلاً بك، {currentUser.displayName || currentUser.email.split('@')[0]}
            </h1>
            <p className="text-xs text-stone-500 dark:text-slate-400" dir="ltr">
              {currentUser.email}
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-2xl border border-stone-200 bg-stone-50/80 p-3.5 text-xs leading-relaxed text-stone-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
          أنت مسجّل الدخول الآن. يتم مزامنة <strong>«رفّي الخاص»</strong> تلقائياً مع حسابك عبر جميع أجهزتك.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#13233a] px-4 py-2.5 text-sm font-bold text-amber-50 transition-colors hover:bg-[#1d3454] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            <ArrowRight className="h-4 w-4" />
            العودة إلى المكتبة
          </Link>

          {currentUser.role === 'admin' && (
            <Link
              href="/admin"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/70 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <ShieldCheck className="h-4 w-4" />
              لوحة الإدارة
            </Link>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <LogOut className="h-4 w-4" />
            تسجيل الخروج
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-stone-200/90 bg-[#FFFDF9] p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-6 flex rounded-2xl border border-stone-200 bg-stone-100/80 p-1 dark:border-slate-800 dark:bg-slate-950">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
            mode === 'login'
              ? 'bg-[#13233a] text-amber-50 shadow-sm dark:bg-amber-500 dark:text-slate-950'
              : 'text-stone-600 hover:text-stone-900 dark:text-slate-400'
          }`}
        >
          <LogIn className="h-4 w-4" />
          تسجيل الدخول
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('signup');
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
            mode === 'signup'
              ? 'bg-[#13233a] text-amber-50 shadow-sm dark:bg-amber-500 dark:text-slate-950'
              : 'text-stone-600 hover:text-stone-900 dark:text-slate-400'
          }`}
        >
          <UserPlus className="h-4 w-4" />
          إنشاء حساب قارئ
        </button>
      </div>

      <p className="mb-5 text-xs leading-relaxed text-stone-600 dark:text-slate-400">
        التسجيل في خزانة مصر <strong>اختياري تماماً</strong> — يمكنك تصفح وقراءة جميع الكتب المتاحة بدون حساب، ويتيح لك الحساب مزامنة «رفّي الخاص» عبر أجهزتك.
      </p>

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'signup' && (
          <div>
            <label
              htmlFor="auth-display-name"
              className="mb-1.5 block text-xs font-bold text-stone-700 dark:text-slate-300"
            >
              الاسم الظاهر (اختياري)
            </label>
            <input
              id="auth-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="مثال: أحمد محمود"
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1.5 block text-xs font-bold text-stone-700 dark:text-slate-300"
          >
            البريد الإلكتروني
          </label>
          <input
            id="auth-email"
            type="email"
            required
            dir="ltr"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="reader@example.com"
            className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="mb-1.5 block text-xs font-bold text-stone-700 dark:text-slate-300"
          >
            كلمة المرور
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={6}
            dir="ltr"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#13233a] px-5 py-3 text-sm font-bold text-amber-50 shadow-sm transition-all hover:bg-[#1d3454] disabled:opacity-60 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              جارٍ المعالجة...
            </>
          ) : mode === 'login' ? (
            <>
              <LogIn className="h-4 w-4" />
              دخول إلى حسابي
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              إنشاء الحساب
            </>
          )}
        </button>
      </form>
    </div>
  );
}
