'use client';

import React from 'react';
import Link from 'next/link';
import { Bookmark, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  action?: 'added' | 'removed';
}

interface ShelfToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export default function ShelfToast({ toast, onDismiss }: ShelfToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-5 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-[#13233a] px-4 py-3 text-xs font-semibold text-amber-50 shadow-2xl sm:right-6 sm:left-auto dark:border-amber-500/50 dark:bg-slate-900"
    >
      <div className="flex min-w-0 items-center gap-2">
        {toast.action === 'added' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        ) : (
          <Bookmark className="h-4 w-4 shrink-0 text-amber-400" />
        )}
        <span className="truncate">{toast.text}</span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/shelf"
          className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition-colors hover:bg-amber-400"
        >
          عرض رفّي
        </Link>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="إغلاق الإشعار"
          className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
